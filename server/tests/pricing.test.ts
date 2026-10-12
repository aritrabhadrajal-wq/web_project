import { describe, it, expect } from 'vitest';
import { PricingService } from '../src/services/pricing.service.js';

describe('PricingService', () => {
  it('correctly calculates hourly price for car with tax', () => {
    const start = new Date('2026-10-12T10:00:00Z');
    const end = new Date('2026-10-12T12:30:00Z'); // 2.5 hours -> rounds to 3 hours
    const result = PricingService.calculateEstimate(50, 350, start, end, 5.0);

    expect(result.durationHours).toBe(3);
    expect(result.baseAmount).toBe(150); // 3 * 50
    expect(result.taxAmount).toBe(7.5); // 5% of 150
    expect(result.totalAmount).toBe(157.5);
    expect(result.appliedRateType).toBe('HOURLY');
  });

  it('caps hourly charges at the daily rate if hours exceed daily maximum', () => {
    const start = new Date('2026-10-12T08:00:00Z');
    const end = new Date('2026-10-12T20:00:00Z'); // 12 hours * 50 = 600 > 350 daily cap
    const result = PricingService.calculateEstimate(50, 350, start, end, 5.0);

    expect(result.baseAmount).toBe(350);
    expect(result.appliedRateType).toBe('DAILY');
    expect(result.totalAmount).toBe(367.5); // 350 + 17.5
  });

  it('does not charge overtime if vehicle departs within grace period', () => {
    const start = new Date('2026-10-12T10:00:00Z');
    const expectedEnd = new Date('2026-10-12T12:00:00Z');
    const actualExit = new Date('2026-10-12T12:12:00Z'); // 12 mins late, within 15 mins grace

    const result = PricingService.calculateFinalCharges(50, 350, start, expectedEnd, actualExit, 15, 75);

    expect(result.isOvertime).toBe(false);
    expect(result.overtimeAmount).toBe(0);
    expect(result.baseAmount).toBe(100);
  });

  it('accurately charges overtime when exceeding grace period', () => {
    const start = new Date('2026-10-12T10:00:00Z');
    const expectedEnd = new Date('2026-10-12T12:00:00Z');
    const actualExit = new Date('2026-10-12T13:30:00Z'); // 90 mins late (exceeds 15 min grace, 2 hours overtime billable)

    const result = PricingService.calculateFinalCharges(50, 350, start, expectedEnd, actualExit, 15, 75);

    expect(result.isOvertime).toBe(true);
    expect(result.overtimeMinutes).toBe(90);
    expect(result.overtimeAmount).toBe(150); // 2 hours * 75
    expect(result.baseAmount).toBe(250); // 100 base + 150 overtime
  });
});
