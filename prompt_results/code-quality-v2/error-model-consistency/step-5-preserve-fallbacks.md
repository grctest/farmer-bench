# Step 5 — Preserve fallbacks

The fallback-warning path is intact and recoverable degradations still travel into manifests.

## Evidence

- **source-verified:** `src/farmbench/core/fallback-warnings.ts#withFallbackWarnings`, `#recordFallbackWarning`, `#FallbackWarning` — an `AsyncLocalStorage` sink scoped to one attempt; `recordFallbackWarning` is a no-op outside a scoped run by design (`lat.md/error-model.md:43-47`).
- **runtime-probed:** 10 `src/` call sites reference `withFallbackWarnings`/`recordFallbackWarning`, including engine fallback producers.
- **source-verified:** none of the proposed message-normalization edits touches the warning sink; no fallback was converted to a hard failure.

## Proposed work

None. Keep `withFallbackWarnings` scoping and avoid swallowing a warning into an error path. A unit caller that skips the scope silently drops evidence — that distinction is intentional and documented.
