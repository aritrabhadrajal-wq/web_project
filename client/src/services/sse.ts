type SSECallback = (data: any) => void;

class SSEClient {
  private eventSource: EventSource | null = null;
  private listeners: Map<string, Set<SSECallback>> = new Map();
  private reconnectTimeout: any = null;

  public connect(userId?: string, facilityId?: string) {
    if (this.eventSource) {
      this.eventSource.close();
    }

    const params = new URLSearchParams();
    if (userId) params.append('userId', userId);
    if (facilityId) params.append('facilityId', facilityId);

    const url = `/sse/stream?${params.toString()}`;
    this.eventSource = new EventSource(url);

    this.eventSource.onopen = () => {
      // connected
    };

    this.eventSource.onerror = () => {
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = setTimeout(() => {
        this.connect(userId, facilityId);
      }, 3000);
    };

    // Generic listener for custom events
    const supportedEvents = [
      'connected',
      'availability_updated',
      'slot_status_changed',
      'checkin_completed',
      'checkout_completed',
      'booking_status_updated',
    ];

    supportedEvents.forEach(eventName => {
      this.eventSource?.addEventListener(eventName, (e: MessageEvent) => {
        try {
          const parsed = JSON.parse(e.data);
          this.notify(eventName, parsed);
        } catch {
          this.notify(eventName, e.data);
        }
      });
    });
  }

  public subscribe(event: string, callback: SSECallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private notify(event: string, data: any) {
    this.listeners.get(event)?.forEach(cb => {
      try {
        cb(data);
      } catch (err) {
        console.error('SSE listener error:', err);
      }
    });
  }

  public disconnect() {
    clearTimeout(this.reconnectTimeout);
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.listeners.clear();
  }
}

export const sseClient = new SSEClient();
