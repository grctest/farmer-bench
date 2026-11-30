# Stage 5 — Shelf life

**Verdict:** Partially functional. The one-time Night haircut and spoilage flag are live and NAV-reconciling, but the only alert fires after spoilage with no pre-expiry deadline or enabling tool (F10-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Night expiry haircut | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:834` | source-verified | pass |
| One-time guard | `:841-847` filters `!batch.spoiled`; `:898-902` sets `spoiled:true` once | source-verified | pass |
| Write-down ledger | `:860-879` cash-neutral losses/inventory posting | source-verified | pass |
| Spoilage alert | `engine/observe-alerts.ts#valueAddedAlerts:1419` — only after `batch.spoiled`, no deadline/enablingTool | source-verified | **F10-03** |
| Status read | `registry/value-added-processing.ts#valueAddedToolEntries` (`get_value_added_status`) | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** Night pass has a live owner-only Night caller; handler reads persisted batch dates.
- **Effective:** expired batch haircut once, flagged `spoiled`, cash-neutral write-down posts; a second Night cannot double-haircut.
- **Observable/recoverable:** spoiled goods observable via status and `valueAddedObservation`; **no pre-expiry alert** exists, so the selling window cannot be acted on in advance (F10-03).
- **Settled/durable:** haircut reconciles inventory value with ledger; invariants bound batches.
- **Repeatable/economical:** repeat cycles work; spoilage enforcement at sale is defective at one outlet (F10-01/F10-02).
- **Finding links:** F10-03, F10-01, F10-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
