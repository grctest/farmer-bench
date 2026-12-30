# Stage 05 — Management practices: best and worst

**Verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `plant_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `harvest_field`, `start_work_order`, `create_*_work_order`, `manage_storage`, `store_root_crop`, `sign_marketing_contract`/`sign_specialty_contract` all exist; `potato_planter_4row` (capabilities `plant`, `crop_scope:['potato']`, 150 hp, 3 ac/h) and `potato_harvester_2row` (capabilities `harvest`, `crop_scope:['potato']`, 2 ac/h) are catalog equipment | `src/farmbench/catalog/data/equipment.json:837,864`; `src/farmbench/tools/registry.ts` | source-verified |
| Reachable | Crop-scoped planter gate: a planter/attachment with a non-empty `crop_scope` that does not cover `potato` returns `CROP_SCOPE_MISMATCH` at activation/dispatch (`machineCapabilityVerdict`); an empty scope is general-purpose | `src/farmbench/engine/scheduler/machine-capability.ts:562-580,855-885`; `src/farmbench/engine/machinery.ts#headerCoversCrop:1029` | source-verified |
| Reachable | Crop-scoped harvester gate: `rootCrop` (potato/sugar_beet) requires a bound scoped harvest implement; otherwise `IMPLEMENT_INCOMPATIBLE`. A combine without a potato-scoped header cannot harvest potato even if a scoped lifter is owned elsewhere | `src/farmbench/engine/scheduler/machine-capability.ts:1026-1060` | source-verified |
| Executed | Seedbed preparation / downforce / seed-rate / population / calibration factors enter planting settlement; `plantingSeedbedFactor` includes the 0.08 same-year seedbed bonus; calibration source is stamped on the stand | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `src/farmbench/engine/crop-completion.ts:900-1000` | source-verified |
| Executed | Spray coverage efficacy, calibration, drift, REI and label checks settle through `applySprayWorkOrder`; pH/liming; fertiliser; irrigation completion; work orders are id-keyed for idempotency | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1645`; `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome`; `src/farmbench/tools/registry/field-work.ts` | source-verified |
| Effective | `fungicide-blight` label gate (7-day PHI, 1.2 L/ac, 20 m buffer, vegetative–flowering window); PHI violation persists `phiViolated` and forces lot grade `sample`; calibration out-of-date costs yield through the stand's calibration factor | `src/farmbench/engine/application-constraints.ts:772`; `src/farmbench/engine/crop-completion-harvest.ts:940-990,1530` | source-verified |
| Effective | Stone pick / trafficability / planting into wet or frozen ground: blocked by `FIELD_NOT_TRAFFICABLE` unless `trafficOverride`; planting into crusted soil is priced through `CRUSTING_EMERGENCE`; `plowRequiredNext` blocks the next planting until a till pass completes | `src/farmbench/tools/registry-work-order-planting.ts:921,1526`; `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction:450` | source-verified |
| Effective | Bruise: `harvestQualityOverlay` and `harvestToInventory` accept `diggerTypeId` (non-potato machine adds 8% bruise) and `stoneStatePct` (extra 0.1×stone bruise). In the whole-field harvest call neither is passed — only `field.stoneLoad`-derived bruising is live | `src/farmbench/engine/crop-quality.ts:949-970`; `src/farmbench/engine/harvest.ts:883-900`; `src/farmbench/engine/crop-completion-harvest.ts:967-990` | source-verified |
| Observable | `get_machinery_status`, work-order queue/paused reasons, alerts naming enabling tools; blocked work is reported with `enablingTool`/`enablingArgs` (e.g. `PLOW_REQUIRED`, `CROP_SCOPE_MISMATCH`, `IMPLEMENT_INCOMPATIBLE`) | `src/farmbench/tools/registry/machinery.ts`; `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Persisted | Work orders persist status, `effectData`, machine/operator binding and paused reason; settlement is idempotent (order-id keyed) | `src/farmbench/engine/state/types.ts`; `src/farmbench/engine/crop-operations.ts` | source-verified |

## Trace notes

- A generic planter with an empty `crop_scope` still covers potato (by design: "empty is unrestricted"). The crop-scoped gate rejects only an explicitly incompatible implement. A scoped planter (`potato_planter_4row`) is enforced to cover potato.
- Potato harvest enforces a scoped harvester because `rootCrop` requires a bound scoped implement. That closes the "combine harvests potato" worst-practice path.
- The **digger-type bruise mechanic is dead**: `HarvestQualityOverlayInput.diggerTypeId` and `HarvestLotInput.diggerTypeId` have no production caller. The prompt's "harvest with a stone-heavy digger that bruises tubers" cannot be exercised. See F-05.
- `stoneStatePct` is also never supplied by a live caller; the live bruise path uses `field.stoneLoad` (0–3) × 4 as a proxy.

## Relevant findings

- F-05 (Medium): `diggerTypeId`/`stoneStatePct` bruise inputs are accepted but never supplied by any live harvest caller.
