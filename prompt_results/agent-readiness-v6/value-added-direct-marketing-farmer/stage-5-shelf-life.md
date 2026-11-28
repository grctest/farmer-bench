# Stage 5 — Shelf life

**Verdict:** Partially functional. The one-time Night haircut and spoilage flag are live, but the only alert fires after spoilage with no pre-expiry deadline or enabling tool (F10-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Night expiry haircut | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:818` | source-verified | pass |
| One-time guard | `advanceProcessingNight` filters `!batch.spoiled` and sets `spoiled:true` once (:825-886) | source-verified | pass |
| Write-down ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` (losses/inventory, cash-neutral) | source-verified | pass |
| Spoilage alert | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1419` — only after `batch.spoiled`, no deadline/enablingTool | source-verified | **F10-03** |
| Status read | `src/farmbench/tools/registry/value-added-processing.ts:91` (`get_value_added_status`) | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** Night pass has a live caller in the shared owner-only Night composer; handler reads persisted batch dates.
- **Effective:** expired batch is haircut once, flagged `spoiled`, and a cash-neutral write-down posts; a second Night cannot double-haircut.
- **Observable/recoverable:** spoiled goods remain observable via `get_value_added_status` and `valueAddedObservation`; **no pre-expiry alert exists**, so the selling window cannot be acted on in advance (F10-03).
- **Settled/durable:** haircut reconciles inventory value with the ledger; invariants bound batches.
- **Repeatable/economical:** repeat cycles work; spoilage enforcement at sale is defective at one outlet (F10-01).
- **Finding link:** F10-03.
