import crypto from 'crypto';

export interface PaymentInitiationResult {
  paymentId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  upiDeepLink?: string;
  gatewayOrderId?: string;
  instructions?: string;
}

export class PaymentService {
  /**
   * Generate human-readable receipt number
   */
  public static generateReceiptNumber(): string {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `RCPT-${today}-${rand}`;
  }

  /**
   * Generates UPI payment intent URI for standard Indian UPI apps (GPay, PhonePe, Paytm, etc.)
   */
  public static generateUpiPaymentLink(
    vpa: string,
    merchantName: string,
    amount: number,
    bookingRef: string
  ): string {
    const encodedMerchant = encodeURIComponent(merchantName);
    const encodedNote = encodeURIComponent(`SmartPark Parking: ${bookingRef}`);
    return `upi://pay?pa=${vpa}&pn=${encodedMerchant}&am=${amount.toFixed(2)}&cu=INR&tn=${encodedNote}`;
  }

  /**
   * Verify Razorpay payment signature
   */
  public static verifyGatewaySignature(
    orderId: string,
    paymentId: string,
    signature: string,
    secret: string
  ): boolean {
    if (!signature || !secret) return false;
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return expected === signature;
  }
}
