# Gate 7 — Recoverable at real cost (oats)

**Gate requirement:** replant, spray, drying/aeration and disposal are
reachable, bounded and charged once with residual damage.

Identity: default audit identity. Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`replant:true`), `spray_field`, `manage_storage` (`dry_batch`, `aerate`, `move`, `prep_bin`), `get_replant_advice`, `sell_spot`/`donate` disposal path |
| Registration and availability predicate | Registered per Gate 1; storage `M/A/E`; spray `M/A/E`; plant `*` `[source-verified]` |
| Handler | `createPlantingWorkOrder`, `sprayHandler`, `manageStorage`, `settleRefusedLotDisposal` `[source-verified]` |
| Engine mutation | New seed debit + new stand; product drawdown + spray record; lot moisture/grade/value rewrite; disposal removes the lot and posts a fee `[source-verified]` |
| Scheduler/Night caller | Seed settles at dispatch `[source-verified: src/farmbench/engine/scheduler/index.ts:1440-1504]`; dryer batches settle in `manage_storage`/Night dryer controller `[source-verified: src/farmbench/engine/drying.ts#recordFinishedDryingBatch]` |
| Persisted state | `seedSettled`, `dryingBatches`, `storageLossPct`, `heatDamageApplied`, lot grade/moisture `[source-verified]` |
| Observation/alert | Replant alert, wet-limit notice, silo-heating notice (Gate 6) |
| Recovery action | Replant / dry / aerate / isolate / dispose |
| Buyer/disposal gate | Severe moisture gate blocks sale until dry; disposal path under the shared refusal (oats has no hard quality refusal) `[source-verified: src/farmbench/engine/elevator.ts#assertLotSaleable;
  src/farmbench/engine/food-safety.ts#refusedLotDisposal]` |
| Ledger/NAV settlement | Seed cash/inventory debit; drying fuel + commercial fee; aeration utilities; disposal fee; lot value write-downs `[source-verified]` |
| Evidence class | source-verified |

## Recovery paths and their bounds

- **Replant.** A failed or thin oats stand accepts `replant:true`, charges the
  full 2.5 bu/ac seed again, and creates a fresh stand. Replant economics use
  the remaining-season GDD and surviving stand fraction rather than a fixed
  heuristic `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:841-885;
  src/farmbench/engine/timing-curves.ts#replantEconomics]`. Residual damage:
  the prior rotation/history row, spent seed, machinery hours and any
  unharvested-marker effect (absent for oats, F6) remain.
- **Spray.** `spray_field` is reachable and paid, and the product label gates
  PHI/REI/plant-back. For oats there is no disease profile to target, so a
  spray cannot change a disease outcome (F1)
  `[source-verified: src/farmbench/engine/pests.ts:339-507]`.
- **Drying.** `manage_storage action=dry_batch` conserves dry matter
  (`output = qty × (100 − m)/(100 − target)`), caps one window at 5,000 bu,
  charges fuel and a commercial fee, and keys the batch once so replay cannot
  double-charge `[source-verified: lat.md/crop-operations.md:35;
  src/farmbench/engine/drying.ts#dryerBatchOnceKey,
  #assertDryingBatchState]`. Heat damage is bounded and persists on the lot.
- **Aeration.** At most 24 fan-hours per call at an engine-owned exchange rate;
  each call charges utilities cash. It does not carry a once key because each
  call is a separate physical fan run. Caveats F4 (regrades on the legacy 15%
  band) and F5 (can remoisten without a wet clock)
  `[source-verified: src/farmbench/engine/drying.ts:597-607,
  :2138-2283]`.
- **Isolation.** Moving a wet lot out of a shared bin costs 500 ¢ once per
  lot/day and clears both bins' stale mate stamps
  `[source-verified: src/farmbench/engine/drying.ts:1486-1509;
  src/farmbench/engine/storage-logistics.ts:919-978]`.
- **Nurse-crop termination.** `terminate_intercrop` is free, banks 20 kg/ha N
  and residue for `oats_nurse`, and mints no grain lot
  `[source-verified: src/farmbench/engine/intercropping.ts:427-475]`.
- **Disposal.** A refused lot can only be disposed of at the posted cost; no
  caller price or donation can turn it into cash
  `[source-verified: src/farmbench/engine/market-sale-paths.ts:242-247;
  src/farmbench/engine/food-safety.ts#refusedLotDisposal]`.

## Verdict

**Pass with caveats.** All four recovery families are reachable, paid and
once-guarded where duplication is possible; residual damage persists. The
caveats are real but bounded: no disease recovery exists for oats (F1), and
aeration can improve a grade above the published safe band or add moisture
without a wet clock (F4, F5).
