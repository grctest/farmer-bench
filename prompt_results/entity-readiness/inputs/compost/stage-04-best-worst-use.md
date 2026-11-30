# Stage 4 — Best and worst use (`compost`)

Good versus bad use is only partially differentiated: stacking a third simultaneously active application books a published waste penalty and expiry is alerted, but there is no rate, growth-stage or calendar-window efficacy gate.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Over-application penalty | `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900`, `MAX_ACTIVE_AMENDMENTS_PER_ID = 2` (soil-amendments.ts:136-139) | source-verified | present |
| Penalty application | `applySoilAmendment` active-same-id count (:170-185,204) | source-verified | present |
| Stale/expiry alert | `amendmentAlerts`, `AMENDMENT_EXPIRY_ALERT_DAYS = 30` (:243,251-293) | source-verified | present |
| Window/rate gate | none in `applySoilAmendment` (:148-188) | source-verified | gap (F-03) |
| Efficacy contrast | factors are constant while active; no out-of-window haircut (`:342-383`) | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `apply_soil_amendment` accepts any field and any M/A/E day; no rate argument.
- **Registration/availability:** single registry entry, phase `M/A/E` (tools/registry/soil-amendments.ts:21).
- **Handler:** the only "bad use" branch is stacking — a third active record of the same id charges `acres × 900` cents; a repeat on the same clock stamp is an idempotent zero-cost acknowledgement (:157-169).
- **Engine mutation:** penalty is written into the record and the ledger memo; out-of-window applications still receive full uptake/water/N factors.
- **Scheduler/Night caller:** Night agronomy consumes active factors without regard to crop stage.
- **Persisted state/invariants:** `isActiveAmendment` bounds the window to `amendmentEndOrdinal`; no crop/window field is persisted.
- **Observation/alert:** `amendment:over_applied` and `amendment:expiring` alerts are wired through `amendmentAlerts` → observe-views.
- **Ledger/NAV:** penalty posts with the same balanced posting, not separately.

## Related findings

F-03 (no timing/window gate), F-06 (alert enabling tool name).

## Resolved / now-fixed

None. The previously reported stale-expiry mis-reporting is closed by the authored-duration fields.

## Evidence class note

All claims **source-verified**; runtime behavior not re-probed. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-03`, `F-06`. No runtime provider or full suite was run.
