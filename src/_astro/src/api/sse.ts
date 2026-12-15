// @lat: [[operator-dashboard#Web client#API client and state#Fetch client and queries]]
export type ConnectionStatus =
  | 'connecting'
  | 'open'
  | 'reconnecting'
  | 'closed';

export interface SubscribeEventsOptions {
  readonly url: string;
  readonly events: readonly string[];
  readonly onEvent: (event: string, data: unknown) => void;
  readonly onStatus?: (status: ConnectionStatus) => void;
}

export function subscribeEvents(options: SubscribeEventsOptions): () => void {
  const source = new EventSource(options.url);
  const listeners: { name: string; handler: (event: MessageEvent) => void }[] =
    [];
  options.onStatus?.('connecting');
  source.onopen = () => options.onStatus?.('open');
  source.onerror = () =>
    options.onStatus?.(
      source.readyState === EventSource.CLOSED ? 'closed' : 'reconnecting',
    );
  for (const name of options.events) {
    const handler = (event: MessageEvent): void => {
      try {
        options.onEvent(name, JSON.parse(String(event.data)));
      } catch {
        // malformed events are ignored
      }
    };
    source.addEventListener(name, handler as EventListener);
    listeners.push({ name, handler });
  }
  return () => {
    for (const listener of listeners) {
      source.removeEventListener(
        listener.name,
        listener.handler as EventListener,
      );
    }
    source.close();
    options.onStatus?.('closed');
  };
}
