import QRCode from 'qrcode';
import crypto from 'crypto';

export interface GeneratedTicketData {
  ticketNumber: string;
  qrToken: string;
  qrCodeDataUrl: string;
}

export class TicketService {
  /**
   * Generates a unique human-readable ticket number
   */
  public static generateTicketNumber(): string {
    const timestamp = Date.now().toString().slice(-6);
    const randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `SP-${timestamp}-${randomHex}`;
  }

  /**
   * Generates a tamper-proof verification token
   */
  public static generateQRToken(): string {
    return crypto.randomBytes(24).toString('hex');
  }

  /**
   * Generates complete ticket payload including base64 QR code image
   */
  public static async generateTicket(bookingRef: string, facilityId: string): Promise<GeneratedTicketData> {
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
    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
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
