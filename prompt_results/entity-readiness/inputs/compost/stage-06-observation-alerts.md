# Stage 6 — Observation and alerts (`compost`)

The status tool and alert publisher disclose active records, factors and expiry/over-application state, but the alerts advertise an unregistered enabling tool name.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Status read | `get_amendment_status` (tools/registry/soil-amendments.ts:42-58) returns records, uptake, water, N | source-verified | present |
| Expiry/over-application alerts | `amendmentAlerts` (soil-amendments.ts:251-293) → observe-views | source-verified | present |
| Enabling tool validity | alerts emit `enablingTool: 'apply_amendment'` (:279,:288); registry only has `apply_soil_amendment` (registry/soil-amendments.ts:21) | source-verified | gap (F-06) |
| Window disclosure | no application-window or rate field in status/data | source-verified | gap (F-03) |

## Complete trace

- **Public tool/action:** `get_amendment_status` (read-only, phase `*`), `fieldId`/`field_id` alias.
- **Registration/availability:** single entry; `findTool(alert.enablingTool)` would fail for `apply_amendment` because no such name is registered anywhere in `src/`.
- **Handler:** field lookup then pure factor reads.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** `amendmentAlerts` is wired into the observation views; expiry uses the authored `amendmentEndOrdinal`.
- **Persisted state/invariants:** record fields are the only disclosed state.
- **Observation/alert:** expiry within 30 days (`AMENDMENT_EXPIRY_ALERT_DAYS`) and any positive `overApplicationPenaltyCents` raise named events.
- **Ledger/NAV:** no settlement effect.

## Related findings

F-06 (enabling-tool name drift), F-03 (no window disclosed).

## Resolved / now-fixed

Alerts are confirmed wired to a live caller; the only remaining defect is the advertised name.

## Evidence class note

All claims **source-verified**; no live observation probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-03`, `F-06`. No runtime provider or full suite was run.
