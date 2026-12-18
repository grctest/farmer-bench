# Stage 9 — Harvest execution and quality grading (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Header scope covers sunflower on corn header | `equipment.json:828`; `machinery.ts#headerCoversCrop:984` | source-verified |
| `checkMachineConfigure` + `COMBINE_SETTING_WINDOWS` binding | `machinery.ts:849,1703`; `registry-work-order-activation.ts:1462` | source-verified |
| `combineLossFromSettings`, `crackedGrainDockPct`, `applyCombineLoss` | `harvest.ts#combineLossFromSettings:354`; `crop-completion-harvest.ts` combine block | source-verified |
| `headerMismatchOutcome`, `rockIngestionOutcome` wired | `harvest.ts:453,516`; `crop-completion-harvest.ts` (`rockOutcome`, `headerMismatch`) | source-verified |
| `harvestToInventory` is the single lot-mint choke point; integer pounds, 28–32 lb/bu, 15% gate, grade/dockage persisted | `harvest.ts#harvestToInventory:808`; `crop-completion-harvest.ts:1407-1469` | source-verified |
| Nutrient export reconciled against soil pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest:328` (called `crop-completion-harvest.ts:830`) | source-verified |
| Rejected work rolls back, does not mint a lot | work-order hooks + `harvestToInventory` validation; `registry-work-order-harvest.ts` | source-verified |
| Oilseed (not grain) grading path; 2,200 lb/ac ceiling bounds quantity | `crop-quality.ts#oilseedLbPerBushel:2609`, `#grainTestWeightBand:2754` (oilseed branch); `yield.ts#yieldPotential:18` | source-verified |
| Cleanout / trailer-bed carryover consumed at intake | `crop-haul.ts#recordTrailerBedCleanout`; `harvest.ts#harvestToInventory` | source-verified |

## Complete trace

- **Public tool / action + schema:** `harvest_field` with `machine_id`, `operator_id`,
  `headerId`, combine settings (`concaveMm`, `fanRpm`, `groundSpeedKph`), `zoneId`/`zones[]`,
  `use: 'forage'`; `manage_harvest` (custom crew, straw fate, grain cart); `get_machine_status`.
- **Registration / availability:** harvest work orders require a mature, un-failed stand,
  scoped header (explicit acknowledgement required on mismatch), qualified machine/operator and
  capacity; caller moisture/grade/price inputs are refused or echoed as ignored.
- **Handler / engine mutation:** `applyHarvestCompletion` in
  `crop-completion-harvest.ts` computes biological/harvested yield in pounds, applies combine loss
  and dockage, bird/shatter/Sclerotinia/bee-hazard/frost factors, pollination value, rotation
  quality and worker skill; `harvestToInventory` stamps grade, moisture, test weight, dockage,
  variety and programme identity and mints `L-<order.id>` once. The Night combine-loss stamp
  prevents double charging.
- **Scheduler / Night caller:** completion fires through both field-operation and work-order
  hooks; deterministic lot id is the idempotency key; `hasCombineLossApplied` guards Night.
- **Persisted state / invariants:** lot quantity (integer pounds), value, grade, `harvestReport`,
  `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex`; `assertHarvestSummaryState` and
  `assertStateInvariants` reject bad quantity/moisture/test-weight and duplicate keys.
- **Observation / alert:** `get_field_status` shows harvest readiness and expected quality;
  header mismatch / rock ingestion are disclosed; `manage_harvest#status` reads harvest summaries.
- **Ledger / NAV:** harvest summary books lot value at settlement and repair costs; cash posts
  only at sale; nutrient export changes soil asset pools.
- **Exact source symbols:** as in matrix.

## Notes

- The 2,200 lb/ac figure is the catalog reference ceiling scaled by soil/timing/quality factors,
  not a hard per-lot integer cap; source-verified nuance (no bushel basis is mixed into the
  pounds lot).
- Runtime dispatcher success and year-boundary replay not probed.
