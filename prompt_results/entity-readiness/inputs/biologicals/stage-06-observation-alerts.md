# Stage 6 — Observation and alerts (`mycorrhizal_inoculant / seed_treatment`)

Status and alerts disclose active records, factors and expiry for both biologicals, but the alerts advertise an unregistered enabling tool name.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Status read | `get_amendment_status` (registry/soil-amendments.ts:42-58) | source-verified | present |
| Expiry/over-application alerts | `amendmentAlerts` (soil-amendments.ts:251-293) → observe-views | source-verified | present |
| Authored-span expiry | `amendmentEndOrdinal` (:112) used at :269 | source-verified | present |
| Enabling tool validity | emits `apply_amendment` (:279,:288); only `apply_soil_amendment` registered | source-verified | gap (F-04) |

## Complete trace

- **Public tool/action:** `get_amendment_status` (read-only, phase `*`).
- **Registration/availability:** single entry; `findTool(alert.enablingTool)` fails for the emitted name.
- **Handler:** field lookup + pure factor reads.
- **Engine mutation:** none.
- **Scheduler/Night caller:** `amendmentAlerts` wired into observation views.
- **Persisted state/invariants:** record fields only.
- **Observation/alert:** 30-day expiry and over-application events; short 60/120-day windows make expiry common.
- **Ledger/NAV:** none.

## Related findings

F-04 (enabling-tool name drift).

## Resolved / now-fixed

Expiry is computed from the authored span, not the capped stamp; confirmed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-04`. No runtime provider or full suite was run.
