"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TicketService = void 0;
const qrcode_1 = __importDefault(require("qrcode"));
const crypto_1 = __importDefault(require("crypto"));
class TicketService {
    /**
     * Generates a unique human-readable ticket number
     */
    static generateTicketNumber() {
        const timestamp = Date.now().toString().slice(-6);
        const randomHex = crypto_1.default.randomBytes(2).toString('hex').toUpperCase();
        return `SP-${timestamp}-${randomHex}`;
    }
    /**
     * Generates a tamper-proof verification token
     */
    static generateQRToken() {
        return crypto_1.default.randomBytes(24).toString('hex');
    }
    /**
     * Generates complete ticket payload including base64 QR code image
     */
    static async generateTicket(bookingRef, facilityId) {
        const ticketNumber = this.generateTicketNumber();
        const qrToken = this.generateQRToken();
        // Verification payload encoded in QR code
        const qrPayload = JSON.stringify({
            tkt: ticketNumber,
            tok: qrToken,
            ref: bookingRef,
            fac: facilityId,
        });
        // Generate high resolution, clean QR code Data URL
        const qrCodeDataUrl = await qrcode_1.default.toDataURL(qrPayload, {
            errorCorrectionLevel: 'H',
            margin: 2,
            width: 320,
            color: {
                dark: '#0f172a', // Deep navy
                light: '#ffffff', // Clean white
            },
        });
        return {
            ticketNumber,
            qrToken,
            qrCodeDataUrl,
        };
    }
}
exports.TicketService = TicketService;
