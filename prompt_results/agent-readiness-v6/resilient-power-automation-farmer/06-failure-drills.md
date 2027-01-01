# Stage 6 — Failure drills

Verdict: **Fully functional (source-verified; re-verified 2026-12-31; full runtime not re-probed)**

Failed wells/pumps block irrigation, failed barns reduce usable housing, failed
bins/silos raise Night shrink, and `repair_infrastructure_asset` clears the exact
seam the failure stamped.

## Evidence matrix

| Drill | Gate / effect | Public tool | Source symbol | Observation / recovery | Evidence |
|---|---|---|---|---|---|
| Failed well/pump blocks irrigation | `failedInfrastructureKinds(state, field.id)` includes `well`/`pump` → `IRRIGATION_ASSET_FAILED` with `failedAssetIds` and `enablingTool: repair_infrastructure_asset`; shared by `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`; active/queued irrigation orders re-checked at Night via `pumpDependentOrdersGate` / `applyPumpDependentOrderExposure` | `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` | `infrastructure-assets.ts#failedInfrastructureKinds` line 1425; `field-work-irrigation-gates.ts#assertIrrigationOrderGates` line 26; `infrastructure-assets.ts#pumpDependentOrdersGate` line 2881 | `get_infrastructure_status` `waterServiceAvailable: false`, `enablingTool: repair_infrastructure_asset`; refusal names failed ids | source-verified |
| Failed barn reduces usable housing | `failedInfrastructureCount(state,'barn')` and `barnCapacityLossHead` subtract `FAILED_BARN_CAPACITY_LOSS_HEAD` from capacity at move time; a failed barn also refuses `setup_housing` with `HOUSING_FULL` naming `repair_structure` | `move_herd`, `setup_housing`, `repair_structure`, `inspect_infrastructure_asset` | `housing.ts#invokeMoveHerd` line 424 (capacity gate ~465–495); `setup_housing` (~309) | `HOUSING_FULL` data carries `usableHousing.capacityHead`, `nominalCapacityHead`, `failedBarns`; `get_infrastructure_status` shows `failed` | source-verified |
| Failed bin/silo raises Night shrink | `failedStorageSpoilageFactor(state, structure.id)` returns `min(2, 1 + 0.25)` for a failed `grain_bin`/`silo`/`flower_cooler`; multiplied into `binPrepSpoilageMultiplier` in `createMarketSystem` at Night; `grainNightShrinkLoss` applies the final loss | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, `get_storage_status` | `infrastructure-assets.ts#failedStorageSpoilageFactor` line 1387; `market-system.ts#createMarketSystem` line 453 (use at ~652); `drying.ts#grainNightShrinkLoss` line 803 | storage status/asset watch; `get_bin_safety_status` shows lot dust/fire risk (not the spoilage multiplier itself) | source-verified |
| Inspect rolls failure | `inspectInfrastructureAsset` requires a seed (`context.seed`) and rolls risk from condition + overdue days; failure stamps `failed` and `failedYear/Day`, condition −15, once only | `inspect_infrastructure_asset` | `infrastructure-assets.ts#inspectInfrastructureAsset` line 1075 | `INSPECTION_DEFECT` code; `get_infrastructure_status.failed`; `enablingTool: repair_infrastructure_asset` | source-verified |
| Repair restores the seam | `repairInfrastructureAsset` sets condition 100, clears `failed` and notice stamps, posts `repairs`/`cash`; tool checks cash first (`INSUFFICIENT_CASH`) and refuses no-op (`NO_REPAIR_NEEDED`); an alternative completed `construct` work order restores via `applyInfrastructureConstruction` without a second cash charge | `repair_infrastructure_asset` | `infrastructure-assets.ts#repairInfrastructureAsset` line 1175; `infrastructure.ts` line 319 | refusal names no-op/unknown; success returns `conditionPct: 100`; subsequent gates clear | source-verified |

## Full trace (failed bin → Night shrink → repair)

1. **Exposed** — `inspect_infrastructure_asset` and `repair_infrastructure_asset`
   are hand-written schemas with `assetId` (exported canonical `asset_id`);
   `get_bin_safety_status` is a `storage` read.
2. **Reachable** — inspect requires the run seed (provided by the dispatcher); both
   mutate in `M/A/E`. `repair_infrastructure_asset` refuses insufficient cash with
   `enablingTool: borrow_operating_line` and refuses a healthy asset.
3. **Executed** — `advanceInfrastructureNight` (called first inside
   `runNightAutomations`, `automation.ts` line 574) and
   `inspectInfrastructureAsset` stamp failures with `failedYearIndex/Day`, and
   `get_infrastructure_status` exposes `failed`.
4. **Effective** — `market-system.ts#createMarketSystem` multiplies the bin prep
   factor by `failedStorageSpoilageFactor(next, structure.id)` at Night; a stored
   grain lot therefore loses 25% more (capped 2×) while the asset is failed. The
   housing move gate deducts 20 head per failed barn.
5. **Observable** — `get_infrastructure_status` shows `failed`, `overdueDays`,
   `enablingTool`; `get_bin_safety_status` shows lot-level dust/fire/entry safety.
6. **Settled and durable** — the repairs ledger posting is balanced and cleared
   through `accountBalanceCents`; `applyInfrastructureServiceDerates` recomputes
   the derived service factors; `assertInfrastructureState` validates ids, fields,
   due days, failure date pairs.
7. **Repeatable** — inspecting an already failed asset does not re-penalise; a
   repaired asset can fail again on a later inspection/seed draw (except where the
   tile blowout cooldown applies).

## Gate assessment

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass | One entry each; correct domains/phases |
| Reachable | Pass | Seed supplied; cash gate named |
| Executed | Pass | Real failure stamps and shared gates |
| Effective | Pass | Every failure changes the dependent engine variable |
| Observable / recoverable | Pass | failed ids, enabling tools, specific refusal codes |
| Settled and durable | Pass | Balanced repair ledger and invariants |
| Repeatable | Pass | Failure/repair cycles work; once-per-asset penalty on re-inspect |

## Notes

- `failedInfrastructureKinds` includes farm-wide assets (`fieldId === undefined`),
  so a farm-wide failed pump blocks irrigation on every field — consistent with the
  documented service scope.
- `get_bin_safety_status` is a confined-space/dust/fire read; the failed-bin shrink
  is observable through `get_infrastructure_status` and the Night dry-matter loss,
  not a score in this tool.

## Post-remediation status (2026-12-31)

Re-verified with no open findings in this stage; F-01, F-05, F-06 and F-07
remediation did not change the failure-drill gates.
