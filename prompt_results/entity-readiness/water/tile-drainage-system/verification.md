# Verification record — Tile drainage system

Re-audited 2026-11-28. Current source HEAD `b170effb` (prior pack was written at `b22a8a34`; four newer commits changed `wildlife.ts`, `soil.ts`, `tile-drainage.ts`, `agronomy.ts`, `input-schema-fallbacks.ts`, the wildlife tool registry and the prompts). Every claim below is `source-verified` against direct reads at HEAD unless otherwise labelled.

## Design docs read (intent)

`lat.md/land-water.md` (Water rights, Irrigation timing, Irrigation hazards and frost, Drainage, Farm utilities, Water operations), `lat.md/crops.md` (Soil; Yield and harvest), `lat.md/precision-agronomy.md` (Vertebrate pests), `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/entity-readiness-implementation.md`, `lat.md/plan-prompts.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, plus root `README.md` and `CHANGELOG.md`. Excluded: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

The docs describe drainage as a durable physical grid sharing gates with irrigation; the source implements that at `tile-drainage.ts` and `automation.ts`. Where the prompt's helper-liveness claims conflict with the docs (`frostGuardActiveOn`, `fieldWaterBudgetView`), source and docs agree with each other and the prompt is stale (TD-04).

## Source reads and exact symbols

| Area | Symbol / location | What was confirmed |
|---|---|---|
| Identity | `engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM:68-73`, `#TILE_DESIGN_BOUNDS:82-90`, `#validateTileSystem:93-138` | 15 m / 1.1 m / 12 mm/day / 95,000¢; bounded design; RangeError rejections |
| Installation | `tools/registry/field-work.ts#install_tile:1045-1150`, `engine/tile-drainage.ts#tileInstallationCostCents:141-150`, `#installTile:154-161` | one ledger posting; duplicate and frozen-ground rejection; grid persisted |
| Coefficients | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:178-195`, `#dailyTileDrainageMm:199-214`, `#tileDrainageForSoilWater:222-238` | blowout ×0.15, blocked outlet ×0.25, condition/control/asset-service derate; hours guard |
| Waterlogging | `tile-drainage.ts#drainedWaterloggingFactor:286-323`, `#drainageTrafficabilityGain:361-373`, `#tileReopensField:380-421` | WFPS 0.55→0.8, gain cap 0.25, soil-temp ≥2 °C gate, stale persisted gain clamped |
| Soil write | `engine/agronomy-field-weather.ts:257-272` | `tileDrainageForSoilWater` → `updateSoilWithFlux`; single writer with night notice |
| Night | `tile-drainage.ts#drainageNightEffects:733-769`, `engine/automation.ts#advanceDrainageNight:201-274` | advisory drainedMm; decay persisted; one `DRAINAGE_MAINTENANCE` posting on day 1 |
| Decay | `tile-drainage.ts#decayTileCondition:592-605`, `#tileAnnualMaintenanceCents:651-655`, `#waterwayAnnualMaintenanceCents:658-662` | 0.015/yr floor 0.35; 250¢/acre; 1,200¢/acre × waterway fraction |
| Yield/uniformity | `water-rights.ts#pivotUniformityFactor:601-619`, `#walkPivotInspection:622-640`; `agronomy.ts:1145-1153` | ≥85%→1 else max(0.5,0.55+pct/200); uniformity factor and pest factor reach settlement |
| Blowout | `tile-drainage.ts#tileBlowoutProbability:458-503`, `#stormTileBlowoutProbability:510-549`, `#applyTileBlowout:562-578`, `#repairTileBlowout:581-589`, `#waterwaySedimentLossKgHa:608-626` | seeded rain/slope/age/outlet; 8% repair at `:552-559`; sediment cap 5,000 |
| Settlement roll | `agronomy-field-weather.ts:139-154`, `tools/registry/infrastructure.ts#repair_tile:885-934` | field slope + outletBlocked at settlement; cost posted once; `NO_BLOWOUT` / `INSUFFICIENT_CASH` |
| Setbacks | `water-rights.ts#fieldWaterSetbackCheck:1035-1071`, `:1186-1199`; `field-work-irrigation-gates.ts` | live at order/settlement; three distances optional and unseeded → TD-02 |
| Observation drift | `tools/registry/infrastructure.ts:866-873`, `tools/registry/observability.ts:2237-2247` | hardcoded `slopePct: 2` / `0`; outlet state omitted → TD-01 |
| Alerts | `observe-alerts.ts:947-948`, `observe-views.ts:2662` | blown-tile alert carries `enablingTool:'repair_tile'`, wildlife alerts published |
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#waterRightCapitalCents`, `state/invariants-extra.ts:1874` | single postings; tile validated at state boundary |
| Completion no-op | `water-rights.ts#applyIrrigateCompletion:1110-1117` | unresolved right returns unchanged state → TD-03 |
| Advisory helpers | `yield.ts:89,175`, `timing-curves.ts#lodgingLossFactor`, `water-rights.ts#frostGuardActiveOn:1388`, `#fieldWaterBudgetView:1417-1477` | first two advisory; latter two have live callers → TD-04/TD-05 |

## Caller sweeps

- `drainageNightEffects` → `engine/automation.ts:212` only.
- `tileDrainageForSoilWater` → `agronomy-field-weather.ts:260`, `tile-drainage.ts:737`.
- `advanceWeedSeedbank` → `agronomy.ts:956`; `decayHerbicideCarryover` → `agronomy.ts:968`.
- `frostGuardActiveOn` → `water-operations.ts:339`, `tools/registry/water-operations.ts:215` (live, not dead).
- `fieldWaterBudgetView` → `tools/registry/observability.ts:566` (read-only reader).
- `waterStressFactor` → barrels only; `lodgingLossFactor` → `validity/metamorphic.ts` only.
- `distanceToWellM|WaterM|HouseM` assignments → grazing/manure pass-through inputs only; no opening-state producer.

## Trace chain (per section 3)

`TOOL_REGISTRY` (`install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops`, `irrigate_field`) → `providerVisibleTools`/`exportToolSchemas` (closed generated schemas; hand-written schema where extra args are read) → `availableToolsForState` (phase/domain gates) → `invokeTool` → `install_tile`/`repair_tile` handler → `installTile`/`repairTileBlowout`/`applyTileBlowout` engine mutation → `runTick` → `agronomy-field-weather` quarter-day soil write + `automation.advanceDrainageNight` → `buildObservation`/`observe-alerts`/`observe-views` → `postLedgerEntry` + `scoring` NAV → `assertStateInvariants`/`invariants-extra` at the tick and year boundary. Each link above has a live caller except where a finding says otherwise.

## Evidence classes and what was not probed

- `source-verified`: all symbol/caller claims above (direct reads at HEAD `b170effb`).
- `committed-artifact`: root `README.md`/`CHANGELOG.md` whole-farm baseline; git history of prior packs.
- `historical`: prior finding IDs and the prompt's stale helper-liveness premises.
- `runtime-probed`: **none**. No operator authorization for a fixed-seed dispatcher run, `bun test`, the full check chain or a model provider. Source arithmetic establishes mechanics, impossibilities and non-destructive rejection structure; it does not establish dispatcher success or per-entity profitability.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `catalog/water.ts#selectWaterSource`, `tools/registry/water.ts#buy_water_right`, `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`, `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`, `community.ts#waterSetbackGate`.
