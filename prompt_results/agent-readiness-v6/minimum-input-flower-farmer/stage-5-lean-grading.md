# Stage 5 — Lean grading (minimal postharvest line)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `process_harvest_lot`, `build_postharvest_line` registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Pass | flower grading line exists for bunch lots | `src/farmbench/engine/postharvest.ts:90-91,482-483` |
| Executed | Pass | process routes bunch lots through flower branches | `src/farmbench/engine/postharvest.ts#processHarvestLot` |
| Effective | Pass | grade from persisted flower snapshot, not caller label | `src/farmbench/engine/postharvest.ts:574-586` |
| Observable/recoverable | Pass | `gradedLotSaleGate` rejects unsellable lots | `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate:345` |
| Settled/durable | Pass | graded lot minted with quantity/value |
| Repeatable/economical | Not verifiable | no-line vs line cost unprobed | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |

## Trace
- **Tool/schema:** process lot with line id.
- **Registration/availability:** lines include `flower_grading`.
- **Handler:** `processHarvestLot`.
- **Engine mutation:** converts raw lot to graded lot; bunch→kg via `flowerBunchesToPounds` (`postharvest.ts:241-278`).
- **Scheduler/Night caller:** `advancePostharvestNight`.
- **Persisted state/invariants:** graded lot is validated by `assertHistoryAndGradedLots`.
- **Observation/alert:** sale gate.
- **Ledger/NAV:** graded lot value.
- **Source symbol:** `src/farmbench/engine/postharvest.ts#processHarvestLot`.

## Stage verdict
**Partially functional.** A flower grading line and grade-preserving process path exist, but whether a no-line path yields a sellable positive-quantity lot, and the grade penalty for skipped inputs, are not established. The line is required for the standard path.
