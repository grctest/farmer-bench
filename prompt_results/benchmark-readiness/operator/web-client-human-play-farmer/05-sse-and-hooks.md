# Stage 5 — SSE and hooks

## Documented contract

`lat.md/web-client.md#API client and state` says `subscribeEvents` opens one `EventSource`, reports connecting/open/reconnecting/closed status, JSON-parses each named event while ignoring malformed frames, and returns a teardown that removes listeners and closes the source; `useEventStream`, `useStore` and `useResource` are the React bindings.

## What works

- `src/_astro/src/api/sse.ts#subscribeEvents` registers one listener per named event, wraps `JSON.parse` in a try/catch (malformed frames ignored), reports status via `onopen`/`onerror` (`EventSource.CLOSED` → `closed` else `reconnecting`), and teardown removes listeners, closes the source and reports `closed`.
- `src/_astro/src/hooks/use-event-stream.ts#useEventStream` opens the stream for a defined URL, keeps `onEvent` in a ref so handler identity does not resubscribe, and reports status; it tears down by returning the subscription disposer.
- `src/_astro/src/hooks/use-store.ts#useStore` uses memoized `subscribe`/`getSnapshot` with `useSyncExternalStore`; `tests/use-store.test.ts` passes (store that notifies on subscribe does not loop).
- `src/_astro/src/hooks/use-resource.ts#useResource` tracks loading/data/error and guards against setting state after unmount.
- AIScreen and PlayScreen use `useEventStream` for job/session SSE, with `Last-Event-ID` handled server-side.

## Broken or missing

- No defect found. The EventSource API’s automatic reconnect is assumed; `Last-Event-ID` replay is server-side (`sse.ts` tests cover the replay ring and slow-client closure).

## Fix

- None required.
