# Stage 6 — Failure drills

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days (1,460 ticks) · **evidence class: source-verified** (static only; runtime not re-probed).

**Stage verdict: Fully functional.** Failed wells/pumps refuse irrigation with an actionable repair hint, failed barns reduce usable housing at move time, failed bins/silos raise Night shrink through the single grain-shrink helper, and repairing the exact failed asset restores the blocked seam. No open finding lands at this stage.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler → engine mutation | Observation / alert | Ledger/NAV | Evidence class |
|---|---|---|---|---|---|---|
| Inspect / repair failed asset | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, phase `'M/A/E'` | `infrastructure.ts` orders 59.92/59.93 (L261–313); requires run seed for inspection | `inspectInfrastructureAsset` rolls condition/overdue-driven failure (`infrastructure-assets.ts:909`); `repairInfrastructureAsset` restores condition 100 and posts recorded repair cost (L1003+) | `INSPECTION_DEFECT`, `get_infrastructure_status.failed`, `daysUntilDue`, `enablingTool:'repair_infrastructure_asset'` | One balanced repair posting per repair | source-verified |
| Failed well/pump blocks irrigation | `irrigate_field` order-time gate | `field-work-irrigation-gates.ts#assertIrrigationOrderGates` (L26–90) called from field-work registry | Reads `failedInfrastructureKinds(state, field.id)`; if `well`/`pump` failed, returns `IRRIGATION_ASSET_FAILED` with failed ids and `enablingTool:'repair_infrastructure_asset'` and no water posting | `get_infrastructure_status.waterServiceAvailable`, asset watch rows | None on refusal | source-verified |
| Failed barn reduces housing | `move_herd`/housing tools | `housing.ts#invokeMoveHerd` (L450–494) | `failedBarns = max(failedInfrastructureCount('barn'), barnCapacityLossHead)`; `capacityHead - failedBarns × FAILED_BARN_CAPACITY_LOSS_HEAD (20)`; refuses `HOUSING_FULL` with reduced figure | `capacityHead`, `nominalCapacityHead`, `failedBarns` in result data | None on refusal | source-verified |
| Failed bins/silos raise Night shrink | Night `createMarketSystem` | `market-system.ts#createMarketSystem` (L433+) TickSystem in `systems.ts:196` | `failedStorageSpoilageFactor(next, structure.id)` multiplies `prepMultiplier` (L622–632) feeding `grainNightShrinkLoss` (L665–671); capped 2× (`infrastructure-assets.ts:1203–1231`) | `SILO_HEATING`/storage notices; `get_nav_breakdown` lot lines | Balanced shrink/value reduction in lot and `storage` ledger | source-verified |
| Bin-entry safety | `get_bin_safety_status`, phase `'*'` | `infrastructure.ts` order 59.96 (L508+) | Read-only; `resolveBinEntrySafety` from persisted lot moisture and daily weather; caller attestation keys ignored/echoed | oxygen/harness/observer gates and dust/mycotoxin risk | None | source-verified |
| Generator failure disables backup | Night failure roll + power gate | `advanceInfrastructureNight`; `generatorInfrastructureFactor` | A failed/≤20% infrastructure generator returns factor 0 → `generatorUsable` false → `powerAvailable` false; `refuel_generator` still needs kW>0 | `get_infrastructure_status`/asset watch shows failed generator + repair hint | No fuel burn when unusable | source-verified |

## Complete trace

1. `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:162`) includes wells, pumps, barns, silos, grain bins and generators. `advanceInfrastructureNight` rolls failures from the run seed and emits kind-coded notices; `inspect_infrastructure_asset` can also roll a defect deterministically with `context.seed`.
2. Irrigation: `assertIrrigationOrderGates` (field-work-irrigation-gates.ts:40–60) checks both active and queued `irrigate_field` orders against `failedInfrastructureKinds`; `applyPumpDependentOrderExposure` (`infrastructure-assets.ts:2674+`, 2808) re-checks at Night for active orders so a pump failing after dispatch emits `PUMP_DEPENDENT_ORDER_BLOCKED` at most once per field per day. Completion also gates on burst and water right (`water-rights.ts:1743–1795`).
3. Housing: `invokeMoveHerd` (housing.ts:458–494) derives usable capacity from failed barns across both the structures and registered-infrastructure seams without double-charging (`Math.max`), and reports the reduced number to the agent.
4. Storage: `market-system.ts:619–671` composes bin-prep, failed-storage spoilage and mixing spreads into one `prepMultiplier` for `grainNightShrinkLoss`; root lots are skipped there because the agronomy Night pass owns root decay, avoiding a second shrink/ledger debit. Failed bin/silo penalty is capped at 1.25× per asset / 2× overall.
5. Recovery: `repairInfrastructureAsset` restores `conditionPct:100`, clears `failed`, and posts the recorded `repairCostCents`; the same `failedInfrastructureKinds`/`infrastructureKindFactor` helpers that produced the block then see a serviceable asset, so irrigation, housing, storage and power seams reopen without a second code path. `get_infrastructure_status` and the asset watch (`observe-views.ts#projectAssetWatch`) name the repair tool throughout.

## Findings at this stage

- None open. RPA-02's failed-generator derate is already correct here (`generatorInfrastructureFactor`, power-system.ts:125–136); its defect is the missing-asset fail-open, covered in Stages 2 and 5.
