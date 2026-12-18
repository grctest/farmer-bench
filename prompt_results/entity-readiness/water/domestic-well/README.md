# Domestic well (`domestic_well`) - water source readiness audit

Prompt: `prompts/plan-prompt/water-01-domestic-well.md`. Snapshot `4c62961e3` (working tree read 2026-12-17).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** - the catalog row, right purchase, well-capacity/drought/energy math, feasibility codes, winterisation/burst seam, observation and NAV bucket are live; but several water tools are registered with provider schemas that strip their functional arguments, the irrigation work order needs a $120,000 pivot machine and is queued (not refused) without one, and a water-round chore can suppress the annual right reset. |
| Economic viability | **Not verifiable** - no authorized fixed-seed run. Source arithmetic shows the paid 25 ML right ($1,175) is bypassed by a free perpetual legacy right on the opening field, adds only $400 of holding NAV, and its delivery requires the $120k pivot machine (more than the $100,000 opening cash). |

No runtime probe was performed. All behavioural claims are source-verified unless a document says otherwise.

## Persona record

Fixed seed `3` (the seed used by the committed v6 counterfactual artifact), ruleset `standard` (difficulty `standard`, observability `full`), opening scenario `standard` (`home_place_40`: 40 leased acres, features `home_yard`, `shed`, `hopper`, $100,000 opening cash), horizon 365 days / 1,460 phase ticks (one crop year), plus a source-level second-season replay analysis. Runtime behaviour is **not re-probed**: no dispatcher probe, test, check chain or model provider was run.

## Documents

- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 4 |
| Medium | 7 |
| Low | 9 |

Historical IDs preserved: `DW-01` (free implicit well) and `DW-02` (default-allowed capacity downgrade) are re-derived below from current source, not copied from the earlier report.

## Key source anchors

`src/farmbench/catalog/data/water/water.json` · `src/farmbench/catalog/water.ts#loadWaterCatalog` · `#parseWaterCatalog` · `#waterSourceById` · `#waterSourceReliableFlowLpm` · `#waterSourceDroughtAvailability` · `#waterSourceCostCents` · `#waterSourceDailyCapacityLpm` · `#selectWaterSource` · `src/farmbench/engine/water-rights.ts#ensureFieldWater` · `#acquireWaterRight` · `#wellCapacityMm` · `#checkIrrigationFeasibility` · `#irrigationVolumeLitres` · `#irrigationEnergyKwh` · `#irrigationEnergyCostCents` · `#irrigationStageWeight` · `#pivotUniformityFactor` · `#winterisationStatus` · `#burstPipeOutcome` · `#applyBurstFromField` · `#fieldWaterSetbackCheck` · `#fieldWaterBudgetView` · `#applyIrrigateCompletion` · `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` · `#recordWateringRound` · `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` · `#effectiveDrainageCoefficientMmPerDay` · `#setOutletBlocked` · `src/farmbench/tools/registry/water.ts#waterToolEntries` · `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` · `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` · `src/farmbench/tools/registry.ts#TOOL_REGISTRY` · `#availableToolsForState` · `#exportToolSchemas` · `src/farmbench/engine/scoring.ts#waterRightCapitalCents`.
