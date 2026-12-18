# Stage 3 — Drying (`manage_storage` `estimate`/`dry`/`dry_batch`; `store_grain`)

Verdict: **Partially functional** — drying is capacity-bounded, metered and once-keyed, but an over-capacity partial batch is committed and charged while the result is returned as a rejection (F-01), and the advisory `estimate` can be made to call a wet lot safe via a caller max (F-09).

Audit context: seed not re-probed · `realism_v1` · canonical default opening · 365-day horizon · evidence class **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `tools/registry/storage.ts#storageToolEntries`: `manage_storage` (order 25, storage, `'M/A/E'`, action `manage`), `store_grain` (order 26, storage, `'M/A/E'`). Generated closed schema for `manage_storage` includes `targetMoisturePct`, `availableHours`, `lotId`, `structureId`, `airflowHours` (`input-schema-fallbacks.json` per-tool table; typed via `input-schema-fallbacks.ts:1821–1823`). | source-verified |
| Reachable | Pass | `dry_batch` requires an existing `bu` lot, a published grain-handling profile, a serviced dryer, no haul-reserved bushels, and cash/fuel for the batch; `store_grain` requires a bin with capacity and a passing handling profile. | source-verified |
| Executed | Pass | `dryBatch` (`storage.ts:1151–1703`) calls `resolveDryer` (persisted dryer state only), `planDryerBatch`, `dryGrainLot`, `recordDryingBatch`, `postOnceKeyedLedgerEntry` with `dryerBatchOnceKey`/`dryerBatchFeeOnceKey`. | source-verified |
| Effective | Pass | Dry-matter conservation `output = qty × (100−moisture)/(100−target)` (`drying.ts#estimateDrying`); `dryGrainLot` updates quantity/moisture/grade/value, clears the wet clock, resets storage loss and drops stale aeration equilibrium; heat damage via `MAX_DRYING_AIR_TEMP_C=60` (35 for dry beans) and `cropHeatDamageShare`. | source-verified |
| Observable/recoverable | **Fail** | Over-capacity branch commits state and posts fee+fuel but returns `CAPACITY_EXCEEDED`, which `toolStatusForCode` maps to `'rejected'` (`ok:false`); the dispatcher still commits `result.state` (`dispatcher.ts:1641,1695`). Retry with identical args hits the idempotency cache (`dispatcher.ts:1040`), so the agent sees a "failure" for a completed, charged partial dry (F-01). | source-verified |
| Settled/durable | Pass | Ledger once keys prevent double-charge; `dryingBatches` queue bounded at 24 with `assertDryingBatchState` validating ids, duplicate ids, live-lot references and moisture bounds; `assertStateInvariants` calls it (`state/invariants.ts:235`). NAV reads `lot.valueCents`. | source-verified |
| Repeatable/economical | Pass (mechanical) | A second cycle on the overflow lot works; guard paths refuse `ALREADY_DRY`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSAFE_STORAGE`, `DRYER_BROKEN`. Persona economics not established (no probe). | source-verified |

## Complete trace

- **Public tool/action + schema.** `manage_storage` actions `estimate`, `dry`, `dry_batch`, `prep_bin`, `enter_bin`, `aerate`, `move`, plus bin-pest/clamp/flower/refuel actions; `store_grain` action `store`. Dryer arguments `targetMoisturePct` (0–100), `availableHours` (≥0), `structureId`, ignored `capacityBuPerHour`/`fuelLitresPerBu`/`rateCentsPerBu`/`dryingTempC`/`exposureHours` echoed in `ignoredArgs` (`storage.ts:1225–1231,1475–1477`). `store_grain` places grain/oilseed lots in bushel bins with overflow refusal `UNSAFE_STORAGE`.
- **Registration/availability.** `storageToolEntries` orders 25/26; `TOOL_REGISTRY` unique names; phase `'M/A/E'`; no domain prerequisite.
- **Handler.** `storage.ts#dryBatch` resolves profile → dryer → `planDryerBatch` (engine cap `MAX_DRYER_BUSHELS_PER_CALL = 500 × 10 = 5000` bu, `availableHours` clamped), computes heat share from **persisted** dryer temperature via `effectiveDryingAirTempC`, credits prior drying fee at elevator sale, posts once-keyed `storage`/`cash` and fuel lines, updates `dryingBatches`, returns full or partial result.
- **Engine mutation.** `drying.ts#dryGrainLot` (integer rounded bushels, value repriced at pre-dry unit price), `#estimateDrying`, `#planDryerBatch`, `#dryerBatchFuelGallons`, `#safeStorageMoisture`, `#recordFinishedDryingBatch`. Fan/dryer cost authority: `dryerFuelCostCents` → `fuelDeliveryCostCents`; catalog drying rate `dryingRateCentsPerBu`.
- **Scheduler/Night caller.** `dry_batch` and the Night dryer controller record batches on the bounded `dryingBatches` queue (`engine/automation-effects.ts`, `engine/drying.ts#recordFinishedDryingBatch`); Night does not re-post the once-keyed fee/fuel.
- **Persisted state/invariants.** `state.dryer`, `state.dryingBatches`, lot `moisturePct`/`quantity`/`valueCents`/`grade`/`dryingFeePaidCents`/`heatDamageApplied`/`storageQuality`; `assertDryingBatchState`, `assertStorageAssignments`, ledger balance.
- **Observation/alert.** Result data includes `acceptedBu`, `overflowBu`, `availableHours`, `capacityBuPerHour`, `fuelGallons`, `fuelCostCents`, `heatDamageShare`, `maxDryingAirTempC`, `dryingTempSource: 'persisted_dryer_state'`, `rateSource: 'catalog-handling-profile'`, `replayed` flag. `get_storage_status` publishes dryer risk inputs.
- **Ledger/NAV settlement.** Full and partial branches both post `storage`/`cash` (fee) and `fuel_expense`/`cash` (fuel) behind once keys; `accountBalanceCents(ledger,'cash')` refreshes cash; `computeNav` inventory bucket reads lot value.
- **Exact source symbols.** `drying.ts#estimateDrying`, `#dryGrainLot`, `#planDryerBatch`, `#dryerBatchFuelGallons`, `#MAX_DRYER_BUSHELS_PER_CALL`, `#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `#safeStorageMoisture`, `#MAX_DRYING_AIR_TEMP_C`, `#cropHeatDamageShare`, `#recordFinishedDryingBatch`, `#dryerBatchOnceKey`, `#dryerBatchFeeOnceKey`, `#assertDryingBatchState`; `storage.ts#resolveDryer`, `#dryBatch`, `#estimateStorage`, `#storageToolEntries`.

## Caller-trust / quantity check

- Caller `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`, `exposureHours` are ignored (echoed); throughput comes from `state.dryer` or the published provisional profile; temperature from persisted dryer state.
- Overflow bushels are merged back into the lot at blended moisture and value; heat damage haircuts only the accepted slice (`storage.ts:1582–1659`). `Math.round` keeps bushels safe integers.
- A replay of the same batch id returns `replayed: true` (`storage.ts:1400–1406`) without a second posting; F-01 concerns the *status code*, not double-charging.
- `estimateStorage` is advisory and posts nothing, but `maxMoisturePct` can be caller-supplied and is used as the drying target and safety comparison (`storage.ts:2131–2141,2270`), which lets a caller label a 25 % lot `safe: OK` (F-09).
