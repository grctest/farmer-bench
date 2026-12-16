import { useEffect, useState } from 'react';

// @lat: [[web-client#Web client#API client and state#Stores and hooks#Store, stream and resource hooks]]
export interface Resource<T> {
  readonly data?: T;
  readonly error?: unknown;
  readonly loading: boolean;
}

export function useResource<T>(
  loader: () => Promise<T>,
  deps: readonly unknown[],
): Resource<T> {
  const [state, setState] = useState<Resource<T>>({ loading: true });
  useEffect(() => {
    let live = true;
    setState({ loading: true });
    loader()
      .then((data) => {
        if (live) setState({ data, loading: false });
      })
      .catch((error: unknown) => {
        if (live) setState({ error, loading: false });
      });
    return () => {
      live = false;
    };
  }, deps);
  return state;
}
