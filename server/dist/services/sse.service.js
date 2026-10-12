"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sseService = void 0;
class SSEService {
    clients = new Map();
    constructor() {
        // Keep-alive heartbeat every 25 seconds
        setInterval(() => {
            this.sendHeartbeat();
        }, 25000);
    }
    registerClient(clientId, res, userId, facilityId) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no'); // Disable buffering for Nginx
        res.flushHeaders?.();
        const client = { id: clientId, userId, facilityId, res };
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
    broadcastToFacility(facilityId, event, data) {
        const payload = JSON.stringify(data);
        this.clients.forEach(client => {
            // Broadcast if client is watching this facility or is listening globally
            if (!client.facilityId || client.facilityId === facilityId) {
                try {
                    client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
                }
                catch (err) {
                    this.clients.delete(client.id);
                }
            }
        });
    }
    broadcastGlobal(event, data) {
        const payload = JSON.stringify(data);
        this.clients.forEach(client => {
            try {
                client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
            }
            catch (err) {
                this.clients.delete(client.id);
            }
        });
    }
    sendToUser(userId, event, data) {
        const payload = JSON.stringify(data);
        this.clients.forEach(client => {
            if (client.userId === userId) {
                try {
                    client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
                }
                catch (err) {
                    this.clients.delete(client.id);
                }
            }
        });
    }
    sendEventToClient(client, event, data) {
        try {
            client.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        }
        catch {
            this.clients.delete(client.id);
        }
    }
    sendHeartbeat() {
        this.clients.forEach(client => {
            try {
                client.res.write(`: heartbeat\n\n`);
            }
            catch {
                this.clients.delete(client.id);
            }
        });
    }
}
exports.sseService = new SSEService();
