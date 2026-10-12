export interface PriceCalculationInput {
  hourlyRate: number;
  dailyRate: number;
  startTime: Date;
  endTime: Date;
  vehicleType: string;
  gracePeriodMinutes?: number;
  overtimeRatePerHour?: number;
}

export interface PriceCalculationResult {
  durationMinutes: number;
  durationHours: number;
  durationDays: number;
  baseAmount: number;
  taxAmount: number;
  totalAmount: number;
  appliedRateType: 'HOURLY' | 'DAILY' | 'MIXED';
  isOvertime: boolean;
  overtimeMinutes: number;
  overtimeAmount: number;
}

export class PricingService {
  /**
   * Vehicle multiplier if specific vehicle rule is not explicitly overridden in DB
   */
  public static getVehicleMultiplier(vehicleType: string): number {
    switch (vehicleType.toUpperCase()) {
      case 'MOTORCYCLE':
      case 'SCOOTER':
        return 0.5; // 50% of base car rate
      case 'CAR':
        return 1.0;
      case 'SUV':
        return 1.25; // 25% premium for larger bay
      case 'VAN':
        return 1.5;
      case 'TRUCK':
        return 2.0;
      default:
        return 1.0;
    }
  }

  /**
   * Calculate standard booking price based on start time and expected end time
   */
  public static calculateEstimate(
    hourlyRate: number,
    dailyRate: number,
    startTime: Date,
    endTime: Date,
    taxPercent = 5.0
  ): PriceCalculationResult {
    const diffMs = endTime.getTime() - startTime.getTime();
    const durationMinutes = Math.max(15, Math.ceil(diffMs / (1000 * 60)));
    const totalHours = Math.ceil(durationMinutes / 60);

    let baseAmount = 0;
    let appliedRateType: 'HOURLY' | 'DAILY' | 'MIXED' = 'HOURLY';
    const durationDays = Math.floor(totalHours / 24);
    const remainderHours = totalHours % 24;

    if (totalHours >= 24) {
      // Days + remainder hours (capped at daily rate)
      const remainderCost = Math.min(remainderHours * hourlyRate, dailyRate);
      baseAmount = (durationDays * dailyRate) + remainderCost;
      appliedRateType = durationDays > 0 && remainderHours > 0 ? 'MIXED' : 'DAILY';
    } else {
      // If hourly rate accumulated exceeds daily rate, cap at daily rate
      if (totalHours * hourlyRate > dailyRate) {
        baseAmount = dailyRate;
        appliedRateType = 'DAILY';
      } else {
        baseAmount = totalHours * hourlyRate;
        appliedRateType = 'HOURLY';
      }
    }

    baseAmount = Math.round(baseAmount * 100) / 100;
    const taxAmount = Math.round((baseAmount * (taxPercent / 100)) * 100) / 100;
    const totalAmount = Math.round((baseAmount + taxAmount) * 100) / 100;

    return {
      durationMinutes,
      durationHours: totalHours,
      durationDays,
      baseAmount,
      taxAmount,
      totalAmount,
      appliedRateType,
      isOvertime: false,
      overtimeMinutes: 0,
      overtimeAmount: 0,
    };
  }

  /**
   * Calculate final charges at checkout considering actual checkout time, grace periods, and overtime
   */
  public static calculateFinalCharges(
    hourlyRate: number,
    dailyRate: number,
    startTime: Date,
    expectedEndTime: Date,
    actualCheckOutTime: Date,
    gracePeriodMinutes = 15,
    overtimeRatePerHour = hourlyRate * 1.5,
    taxPercent = 5.0
  ): PriceCalculationResult {
    // 1. Initial booked amount estimate
    const initialEstimate = this.calculateEstimate(hourlyRate, dailyRate, startTime, expectedEndTime, taxPercent);

    // 2. Check if actual exit time exceeded expected end time + grace period
    const diffMs = actualCheckOutTime.getTime() - expectedEndTime.getTime();
    const overtimeRawMinutes = Math.floor(diffMs / (1000 * 60));

    if (overtimeRawMinutes <= gracePeriodMinutes) {
      // Within grace period! No extra charge
      return initialEstimate;
    }

    // Overtime charges apply for the billable overtime beyond expected time
    const billableOvertimeMinutes = overtimeRawMinutes;
    const overtimeHours = Math.ceil(billableOvertimeMinutes / 60);
    const overtimeAmount = Math.round(overtimeHours * overtimeRatePerHour * 100) / 100;

    const baseAmount = initialEstimate.baseAmount + overtimeAmount;
    const taxAmount = Math.round((baseAmount * (taxPercent / 100)) * 100) / 100;
    const totalAmount = Math.round((baseAmount + taxAmount) * 100) / 100;

    return {
      durationMinutes: Math.max(15, Math.ceil((actualCheckOutTime.getTime() - startTime.getTime()) / (1000 * 60))),
      durationHours: Math.ceil((actualCheckOutTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)),
      durationDays: Math.floor(Math.ceil((actualCheckOutTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)) / 24),
      baseAmount,
      taxAmount,
      totalAmount,
      appliedRateType: initialEstimate.appliedRateType,
      isOvertime: true,
      overtimeMinutes: billableOvertimeMinutes,
      overtimeAmount,
    };
  }
}
