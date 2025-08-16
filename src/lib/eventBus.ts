// Simple in-memory event bus for cross-screen communication (no external deps)
// Not persistent; suitable for lightweight dev features like Plaid sandbox sync.

export type EventHandler<T = any> = (payload: T) => void;

const listeners: Record<string, Set<EventHandler>> = {};

export function on<T = any>(event: string, handler: EventHandler<T>) {
  if (!listeners[event]) listeners[event] = new Set();
  listeners[event].add(handler as EventHandler);
  return () => off(event, handler);
}

export function off<T = any>(event: string, handler: EventHandler<T>) {
  const set = listeners[event];
  if (set) set.delete(handler as EventHandler);
}

export function emit<T = any>(event: string, payload: T) {
  const set = listeners[event];
  if (set) {
    for (const handler of Array.from(set)) {
      try {
        handler(payload);
      } catch (e) {
        console.warn("eventBus handler error", e);
      }
    }
  }
}
