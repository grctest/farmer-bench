import { useEffect, useRef, useState } from 'react';
import { type ConnectionStatus, subscribeEvents } from '../api/sse.ts';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Store, stream and resource hooks]]
export interface UseEventStreamOptions {
  readonly url: string | undefined;
  readonly events: readonly string[];
  readonly onEvent: (event: string, data: unknown) => void;
}

export function useEventStream(options: UseEventStreamOptions): {
  status: ConnectionStatus;
} {
  const [status, setStatus] = useState<ConnectionStatus>('closed');
  const handlerRef = useRef(options.onEvent);
  handlerRef.current = options.onEvent;

  useEffect(() => {
    if (options.url === undefined) {
      setStatus('closed');
      return;
    }
    return subscribeEvents({
      url: options.url,
      events: options.events,
      onEvent: (event, data) => handlerRef.current(event, data),
      onStatus: setStatus,
    });
  }, [options.url, options.events.join('\u0000')]);

  return { status };
}
