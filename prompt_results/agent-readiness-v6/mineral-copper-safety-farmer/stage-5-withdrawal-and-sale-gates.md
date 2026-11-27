# Stage 5 — Withdrawal and sale gates

## Stage verdict

Partially functional. Copper withdrawal is persisted as 112 ticks (28 days) on group treatments or per-animal stamps and the authoritative gate blocks live-animal/product outlets with specific codes and an observable release path (source-verified; runtime not re-probed).

## Scope

Verify copper withdrawal persists in ticks/days and blocks every live-animal and product outlet through the authoritative sale gate, with correct herd-level versus cohort/individual codes and an observable release path.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Sale/collect tools M/A/E (`cull_livestock`, `send_to_processing`, `sell_product`, `manage_livestock action=sell|auction|processor_delivery`). | source-verified |
| Provider schema / fallback / aliases | No caller-supplied withdrawal override is accepted; `animalIds`/`cohortId` scope individual sales. | source-verified |
| Dispatcher validation | `validateToolArgs`; gate codes surface as `rejected` via `toolStatusForCode`. | source-verified |
| Handler | Four gate call sites forward `WITHDRAWAL_BLOCKED`, `COHORT_MIXED_WITHDRAWAL`, `withdrawalTicksRemaining`, `blockingTreatmentId` (`animal-care.ts:666,862`; `registry-livestock-sales.ts:458`; `markets.ts:948`). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` writes `TreatmentRecord` with `withdrawalTicks=112` or per-head `untilDay`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/tick.ts#runTick` advances ticks; clock withdrawal expiry is derived, not a scheduled write. | source-verified |
| Persisted state / invariants | `herd.treatments`, individual `withdrawalUntilDay`; `assertLivestock` validates treatment shape. | source-verified |
| Observation | `get_herd_status.withdrawal`, `get_observation` alerts with `WITHDRAWAL_ACTIVE`, enabling tool `get_observation`. | source-verified |
| Ledger / NAV / scoring | Rejected sales post nothing; accepted sales post once; head loss already priced in NAV. | source-verified |

## Positive path

After a copper dose, every outlet returns `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` until 112 ticks pass; then the gate returns `OK` and the lot can sell.

## Negative / guard path

A mixed individually-dosed flock reports `COHORT_MIXED_WITHDRAWAL` with `blockedIds`; group-dosed herds report `WITHDRAWAL_BLOCKED`; no outlet accepts a caller label that clears the hold.

## Citations

`src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (:641+); `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; `src/farmbench/tools/registry/foundation.ts:311-320`.

## Stage findings

- No withdrawal-parity defect confirmed; MN-02 affects how deficiency flags are cleared, not treatment-based withdrawal enforcement.
