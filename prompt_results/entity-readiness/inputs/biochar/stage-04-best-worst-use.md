# Stage 4 — Best and worst use (`biochar`)

Bad use is differentiated only by the stacking waste penalty and expiry alerts; there is no rate, timing or window efficacy contrast.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Over-application penalty | `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900`, `MAX_ACTIVE_AMENDMENTS_PER_ID = 2` (soil-amendments.ts:136-139) | source-verified | present |
| Penalty application | active-same-id branch (:170-185) | source-verified | present |
| Expiry alert | `AMENDMENT_EXPIRY_ALERT_DAYS`, `amendmentAlerts` (:243,251-293) | source-verified | present |
| Window/rate gate | none | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` with no rate or window argument.
- **Registration/availability:** phase `M/A/E`, single registry entry.
- **Handler:** third simultaneous active application books the 900¢/acre penalty; same-stamp repeat is a zero-cost acknowledgement (:157-169).
- **Engine mutation:** penalty stored on record and posted once.
- **Scheduler/Night caller:** Night agronomy applies full factors to any active record.
- **Persisted state/invariants:** `isActiveAmendment` bounds life by absolute end ordinal.
- **Observation/alert:** over-applied and expiring events via `amendmentAlerts`.
- **Ledger/NAV:** penalty included in the single posting.

## Related findings

F-03 (no timing/window gate), F-04 (alert enabling-tool name).

## Resolved / now-fixed

None.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `agronomy.ts`, `crop-operations.ts`, `fertilizer.ts`. Open finding(s) carried here: `F-03`, `F-04`. No runtime provider or full suite was run.
