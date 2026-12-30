# Gate 7 — Recoverable at real cost

**Verdict: Fully functional.** Replant, corrective spray, drying/aeration and disposal are reachable, priced once, and leave residual damage. No free reset exists.

Evidence class: `source-verified`.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `get_replant_advice`, `plant_field replant=true`, `spray_field`, `manage_storage` (`dry_batch`/`aerate`), `dispose_expired_finished_good`, `donate` | tool entries | source-verified |
| Handler | `replantEconomics`, `applySprayWorkOrder`, `estimateDrying`, disposal helpers | see below | source-verified |
| Engine mutation | seed re-issued and replant cost posted; spray chemical cost; drying fuel + fee; disposal write-off | `crop-operations.ts`, `storage.ts` | source-verified |
| Scheduler / Night | `applyCropWorkOrderCompletion` clears failed stand then replant; Night runs drying/spoilage | `runTick` | source-verified |
| Persisted state | new `cropStand` (replant), `ledger` entries, `inventory` lot changed, `workOrders` terminal | `FarmState` | source-verified |
| Observation / alert | replant/crust/population, aeration alerts name the enabling tool | `observe-alerts.ts` | source-verified |
| Recovery action | bounded, once-keyed | `dryerBatchOnceKey`, `dryerBatchFeeOnceKey` | source-verified |
| Buyer / disposal gate | disposal costs `LOT_DISPOSAL_COST_CENTS`; `donate` refuses unsound lots | `food-safety.ts`, `community.ts:1415` | source-verified |
| Ledger / NAV | every recovery posts a ledger debit; no NAV mint | `postLedgerEntry` | source-verified |

## Recovery paths

1. **Replant.** `REPLANT_REQUIRED` (`registry-work-order-planting.ts:905`) carries `replantEconomics` (remaining season GDD vs crop GDD, surviving stand fraction, price, cost). With `replant:true` the failed stand is replaced; residual damage is the lost growing days and the new seed cost, both bounding the recovery.
2. **Corrective spray.** `spray_field` charges chemical + application; `applyCropNutrientUptake`/pest pressure are reduced only for the treated window; residual `infectionPressure` and resistance remain.
3. **Drying / aeration.** `manage_storage action=dry_batch` charges `dryerFuelCostCents` and `dryerBatchFeeOnceKey` per batch; `aerate` lowers moisture toward `aerationEquilibriumMoisturePct`; both are once-keyed so a second call cannot mint value. Residual: `grainGradeAfterDrying` may still cap grade.
4. **Disposal.** `dispose_expired_finished_good` and refused-lot disposal remove a spoiled lot and post the published disposal cost; residual: lost book value and no revenue.

## Bounded-once proof

- Dryer batch and fee use once-key idempotency keys (`dryerBatchOnceKey`, `dryerBatchFeeOnceKey`) in `storage.ts`.
- Spray/fertilise completion is keyed by order id; a replay returns the same effect data.
- Replant requires `failedStand` and cannot occur on a healthy stand (`FIELD_OCCUPIED`).
- Disposal removes the lot so it cannot be disposed or sold twice.

## Positive / negative checks

- **Positive:** a failed soybean stand replants with `replant:true` and posts exactly one seed expense; drying a wet lot posts one dryer fee and one fuel debit.
- **Negative:** a second `dry_batch` on the same batch key does not double-charge; replanting a healthy stand returns `FIELD_OCCUPIED`; a refused lot cannot be rescued by `donate`.
