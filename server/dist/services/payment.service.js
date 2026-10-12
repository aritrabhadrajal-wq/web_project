"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const crypto_1 = __importDefault(require("crypto"));
class PaymentService {
    /**
     * Generate human-readable receipt number
     */
    static generateReceiptNumber() {
        const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const rand = crypto_1.default.randomBytes(3).toString('hex').toUpperCase();
        return `RCPT-${today}-${rand}`;
    }
    /**
     * Generates UPI payment intent URI for standard Indian UPI apps (GPay, PhonePe, Paytm, etc.)
     */
    static generateUpiPaymentLink(vpa, merchantName, amount, bookingRef) {
        const encodedMerchant = encodeURIComponent(merchantName);
        const encodedNote = encodeURIComponent(`SmartPark Parking: ${bookingRef}`);
        return `upi://pay?pa=${vpa}&pn=${encodedMerchant}&am=${amount.toFixed(2)}&cu=INR&tn=${encodedNote}`;
    }
    /**
     * Verify Razorpay payment signature
     */
    static verifyGatewaySignature(orderId, paymentId, signature, secret) {
        if (!signature || !secret)
            return false;
        const expected = crypto_1.default
            .createHmac('sha256', secret)
            .update(`${orderId}|${paymentId}`)
            .digest('hex');
        return expected === signature;
    }
}
exports.PaymentService = PaymentService;
