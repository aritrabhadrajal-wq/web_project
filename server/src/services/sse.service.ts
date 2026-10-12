import { Response } from 'express';

interface SSEClient {
  id: string;
  userId?: string;
  facilityId?: string;
  res: Response;
}

class SSEService {
  private clients: Map<string, SSEClient> = new Map();

  constructor() {
    // Keep-alive heartbeat every 25 seconds
    setInterval(() => {
      this.sendHeartbeat();
    }, 25000);
  }

  public registerClient(clientId: string, res: Response, userId?: string, facilityId?: string) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable buffering for Nginx
    res.flushHeaders?.();

    const client: SSEClient = { id: clientId, userId, facilityId, res };
    this.clients.set(clientId, client);

    // Initial connection message
    this.sendEventToClient(client, 'connected', {
      clientId,
      status: 'connected',
      timestamp: new Date().toISOString(),
    });

    return () => {
      this.clients.delete(clientId);
    };
  }

  public broadcastToFacility(facilityId: string, event: string, data: any) {
    const payload = JSON.stringify(data);
    this.clients.forEach(client => {
      // Broadcast if client is watching this facility or is listening globally
      if (!client.facilityId || client.facilityId === facilityId) {
        try {
          client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
        } catch (err) {
          this.clients.delete(client.id);
        }
      }
    });
  }

  public broadcastGlobal(event: string, data: any) {
    const payload = JSON.stringify(data);
    this.clients.forEach(client => {
      try {
        client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
      } catch (err) {
        this.clients.delete(client.id);
      }
    });
  }

  public sendToUser(userId: string, event: string, data: any) {
    const payload = JSON.stringify(data);
    this.clients.forEach(client => {
      if (client.userId === userId) {
        try {
          client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
        } catch (err) {
          this.clients.delete(client.id);
        }
      }
    });
  }

  private sendEventToClient(client: SSEClient, event: string, data: any) {
    try {
      client.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
      this.clients.delete(client.id);
    }
  }

  private sendHeartbeat() {
    this.clients.forEach(client => {
      try {
        client.res.write(`: heartbeat\n\n`);
      } catch {
        this.clients.delete(client.id);
      }
    });
  }
}

export const sseService = new SSEService();
