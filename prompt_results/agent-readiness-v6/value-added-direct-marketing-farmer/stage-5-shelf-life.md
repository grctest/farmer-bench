# Stage 5 - Shelf life

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | Night pass `advanceProcessingNight`; readout `get_value_added_status` | source-verified |
| Reachable | Pass | runs whenever `valueAdded.batches` exists (`value-added-processing.ts:929-930`) | source-verified |
| Executed | Pass | called by `runNightDomainPasses` (`engine/labor-system.ts:500`) | source-verified |
| Effective | Pass | dated shelf life from `producedYearIndex*365 + producedDay + shelfLifeDays` (`931-938`) | source-verified |
| Observable/recoverable | Pass | spoiled batches exposed with `enablingTool: dispose_expired_finished_good` (`value-added-processing.ts:184-189`) | source-verified |
| Settled/durable | Pass | one-time haircut guarded by `batch.spoiled`; cash-neutral `losses`/`inventory` write-down (`942-973`) | source-verified |
| Repeatable | Pass | second Night skips already-spoiled lots | source-verified |

## Trace

- **Tool/schema:** no direct tool; Night pass plus status/disposal tools.
- **Registration/availability:** Night domain pass in `labor-system.ts`.
- **Handler:** `advanceProcessingNight`.
- **Engine mutation:** marks `spoiled: true`, reduces lot `valueCents` by `SHELF_LIFE_SPOILAGE_SHARE = 0.6`, posts the matching write-down.
- **Scheduler/Night:** `runNightDomainPasses` -> `advanceProcessingNight` (`labor-system.ts:500`).
- **Persisted state/invariants:** `ProcessingBatchState.spoiled`, lot value; `assertValueAddedState`.
- **Observation/alert:** status readout; `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` (`value-added-processing.ts:443`).
- **Ledger/NAV:** debit `losses` / credit `inventory` for exactly the haircut, so NAV and ledger agree and no second haircut is posted.
- **Source symbols:** `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `#finishedGoodSaleGate`, `#disposeExpiredFinishedGood`.
- **Evidence class:** source-verified.

Fully functional. One Low timing finding remains (F10-02): the haircut is applied only in the Night pass.
