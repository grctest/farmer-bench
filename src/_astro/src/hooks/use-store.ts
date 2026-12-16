import type { ReadableAtom } from 'nanostores';
import { useCallback, useSyncExternalStore } from 'react';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Store, stream and resource hooks]]
/**
 * Subscribes a component to a nanostores atom through useSyncExternalStore.
 *
 * The subscribe and snapshot functions are memoized per store: a fresh
 * function each render makes React resubscribe on every render, and fetcher
 * stores notify plus refetch on subscribe, which would loop until React throws
 * the maximum-update-depth error.
 */
export function useStore<T>(store: ReadableAtom<T>): T {
  const subscribe = useCallback(
    (listener: () => void) => store.subscribe(listener),
    [store],
  );
  const getSnapshot = useCallback(() => store.get(), [store]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
