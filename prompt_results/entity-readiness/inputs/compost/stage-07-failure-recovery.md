# Stage 7 — Failure modes and recovery (`compost`)

Rejections are specific and non-destructive and repeat applications are idempotent, but there is no distinct out-of-window, wrong-crop or caller-forged-rate rejection because the handler has no such inputs or gates.

## Evidence matrix

| Case | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Unknown field / product | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` (soil-amendments.ts:150,152) | source-verified | present |
| Record cap | `RECORD_CAP_EXCEEDED` at `MAX_AMENDMENTS_PER_FIELD = 6` (:154-156) | source-verified | present |
| Insufficient cash | `INSUFFICIENT_FUNDS`, state returned unchanged (:186-188) | source-verified | present |
| Duplicate application | idempotent `ok:true, costCents:0` on same clock stamp (:160-169) | source-verified | present |
| Out-of-window / wrong crop / forged rate | no validation branch | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment`; handler returns a `code` plus unchanged state on every rejection.
- **Registration/availability:** dispatcher passes validated, normalized args; no caller-supplied price/quantity/rate exists on this tool.
- **Handler:** all checks happen before the ledger call, so rejections post nothing.
- **Engine mutation:** only on success; over-application is a priced success, not a rejection.
- **Scheduler/Night caller:** n/a for rejections.
- **Persisted state/invariants:** state object returned unchanged on failure; invariants remain satisfied.
- **Observation/alert:** failure codes are specific enough to recover (order/earn cash, choose another field, wait for expiry).
- **Ledger/NAV:** no posting on rejection or idempotent repeat.

## Related findings

F-03 (missing window/crop/rate gates and rejection codes).

## Resolved / now-fixed

Duplicate handling and non-destructive rejection were re-verified; no double charge or state corruption found.

## Evidence class note

All claims **source-verified**; no dispatcher probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-03`. No runtime provider or full suite was run.
