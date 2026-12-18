# Stage 3 — Seedbed and downforce (source-verified)

**Verdict: Partial / blocked on the shipped opening.** The factors exist and are correctly composed on zone-less fields; the default opening routes every plant call through the zoned handler, which drops all of these arguments, and the WFPS advisories published to the agent never reach settlement.

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tool / action / schema | `plant_field` (`field-work.ts#fieldWorkToolEntries` 287–366) schema admits `planterDepthIn`/`planterDepth`/`depthIn`, `downForcePsi`/`down_force_psi`/`downForce`, `seedPlateId`/`seed_plate_id`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa`, `targetPopulation*`; `configure_machine` (`registry/machinery-configure.ts#148`+) stamps `implementWeightKg`/`tyrePressureKpa` and factory options | source-verified |
| Registration / availability | `plant_field` order 11 phase `'*'`; `configure_machine` registered in machinery domain; both provider-visible; no hidden placeholder | source-verified |
| Handler | whole-field `createPlantingWorkOrder` parses/validates depth (992–1012), plate/meter/cleanout (1226–1308), weight/tyre (1346–1385) and stamps them into `effectData` (1389–1428); `createZonedPlantingWorkOrder` parses only `rowSpacingM` (1867–1880) and none of the persona's setup fields | source-verified |
| Engine mutation | whole-field `applyPlantCompletion`: `setupFactor` (977–984), `seedbedFactor` (1027–1044), compaction (1183–1225); zoned `plantZone` receives only seedLotId/rowSpacingM (`crop-zone-commit.ts#922-973`) | source-verified |
| Scheduler / Night caller | `runScheduler` skips `applyCropWorkOrderCompletion` for zoned orders (index.ts 2677, 2651–2666) and calls `applyZoneDECommit` (1167–1173) | source-verified |
| Persisted state / invariants | whole-field stand carries `planterDepthIn`/`downForcePsi` (crop-completion.ts 1139–1144) and field carries compaction; zone stand type accepts those fields (`crop-zones.ts#plantZone` 561–566) but no caller supplies them; `zoneStandPlanterParity` (603–625) has no live caller | source-verified |
| Observation / alert | `get_field_status` exposes `seedbedPrepared`, `seedbedQuality`, `seedbedCurrentYear`, `establishment`; `plant_field` result publishes `seedbedWetnessFactor`/`downforceWetnessFactor` (1745–1746) and `plate_mismatch`/`meter_mismatch`/`tender_unverified` warnings; zoned result publishes neither factor | source-verified |
| Ledger / NAV | compaction and yield factors reach `yieldPotentialPerAcre`; no direct seedbed charge; NAV via `growingCropValueCents` on persisted stands | source-verified |

## Engine-factor detail (source-verified)

- `plantingSeedbedFactor` (`crop-interventions.ts#52-126`): planter depth via `planterDepthFactor`; population via `seedRateSeedsPerAcre` then `populationYieldFactor`; downforce via `downForceEstablishmentFactor`; prepared-seedbed bonus `SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` only when `seedbedYearIndex === currentYearIndex`; result clamped to `[0, 1.08]`.
- `downForceEstablishmentFactor` (`crop-interventions.ts#133-144`): ×0.95 outside 40–150 psi, ×0.93 above 120 psi when `saturation > 0.85`, ×0.95 below 40 psi when `saturation < 0.4`, floored at 0.85. Settlement passes static `field.soil.saturation` (`crop-completion.ts#1035`), while the live-WFPS helpers `seedbedWetnessFactor`/`downforceWetnessFactor` (`soil.ts#423-438`) have no settlement caller (F-SP-06).
- `plateMeterEstablishmentFactor` (`crop-completion.ts#467-482`): 0.7 for a wrong plate, 0.9 for a wrong meter, floored at 0.5; `tenderCleanoutVerified === false` costs 0.97 (984); a factory-fitted precision meter adds 1.03 (983). The whole-field booking rejects the very mismatches that would trigger 0.7/0.9 (1254–1291), so those branches are unreachable from the public tool (F-SP-03).
- There is **no separate public seedbed-preparation tool**: `field.seedbedPrepared`/`seedbedQuality` exist as state, but no `plant_field` argument writes them on this path; the +8% only pays on a field already stamped by another operation (F-SP-04 note).

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Depth/population/downforce/prepared seedbed compose into establishment | `crop-interventions.ts#52-126`, `crop-completion.ts#1027-1064` | source-verified | Pass (whole-field only) |
| Actual saturation reaches downforce factor | `crop-completion.ts#1035` passes `field.soil.saturation`; `crop-interventions.ts#100-107` | source-verified | Pass for static value; ⚠️ F-SP-06 for live WFPS |
| Plate/meter mismatch prices establishment | `crop-completion.ts#467-482, 977-984` vs `registry-work-order-planting.ts#1254-1291` | source-verified | **Fail — F-SP-03** |
| Zoned planting applies the same factors | zoned effectData 2117–2156; `crop-zone-commit.ts#922-973`; `runScheduler` 2677 | source-verified | **Fail — F-SP-04** |
| Configure-machine weight/tyre reach whole-field compaction | `machinery-configure.ts#480-542, 683-685`; `crop-completion.ts#1183-1225`; `soil-grading.ts#compactionUplift` 97–123 | source-verified | Pass |
| WFPS advisory factors drive settlement | no callers beyond `registry-work-order-planting.ts#1745-1746` | source-verified | **Fail — F-SP-06** |

**Findings:** F-SP-04 (Critical), F-SP-03 (Medium), F-SP-06 (Medium). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md). Runtime was not re-probed.
