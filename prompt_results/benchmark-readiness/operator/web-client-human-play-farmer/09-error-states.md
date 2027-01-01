# Stage 9 — Error states

## Documented contract

`lat.md/web-client.md` says every mounted island is wrapped by a React error boundary from `error-boundary.tsx`; shared loading, empty and error views live in `states.tsx` with a shared session list; a global toast surface lives in `toaster.tsx`; the client must surface the real API error code rather than swallow it.

## What works

- `src/_astro/src/components/common/error-boundary.tsx#ErrorBoundary` / `withErrorBoundary` catches render errors, logs to console, shows the error message and a “Try again” reset. Islands (`ModeChooser`, `AIScreen`, etc.) are exported through `withErrorBoundary`.
- `src/_astro/src/components/common/states.tsx#ErrorState` renders `ApiClientError` as `${message} (${code}, ${requestId})` plus a plain-language `explainCode(code)` sentence and optional Retry button. Non-API errors fall back to the message. It does not swallow the code.
- `LoadingState`, `EmptyState`, `PageHeader`, `StatCard` provide shared loading/empty chrome; `session-list.tsx` is shared.
- `src/_astro/src/components/common/toast-store.ts` + `toaster.tsx` implement the global toast surface (dismissible, `aria-live`).
- `src/_astro/src/api/client.ts` maps non-JSON responses and HTTP failures to `ApiClientError` with `code: 'INTERNAL'` and a status/message rather than silently resolving `undefined`.

## Broken or missing

- No defect found in the error-surface seam.

## Fix

- None required.
