import { describe, it, expect } from 'vitest';
import { TicketService } from '../src/services/ticket.service.js';

describe('TicketService', () => {
  it('generates well-formatted ticket numbers and cryptographically secure tokens', async () => {
    const bookingRef = 'BK-TEST-1234';
    const facilityId = 'fac-test-5678';

    const ticket = await TicketService.generateTicket(bookingRef, facilityId);

    expect(ticket.ticketNumber).toMatch(/^SP-\d+-[A-F0-9]+$/);
    expect(ticket.qrToken.length).toBe(48); // 24 bytes in hex
    expect(ticket.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
  });
});
