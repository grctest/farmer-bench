# Stage 5 - Management practices: best and worst

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crop-operations.md#Interventions` and `lat.md/crops.md#Tillage strategy and field plans`
price seedbed, spray, re-entry and tillage discipline; `lat.md/tool-domains.md#Work-order tools`
pins label blocking.

## Trace

| Practice | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Seedbed | Same-year prepared seedbed earns up to +8%; stale label earns nothing | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#SEEDEBED_ESTABLISHMENT_BONUS_PCT` |
| Seeding rate | 140,000 seeds/ac, band-checked, population factor capped at 1 | `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/tools/registry-work-order-planting.ts#seedPopulationOutcome` |
| Final stand | 0.875 folded into yield potential | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-zones.ts#plantZone` |
| Depth / downforce | Soybean optimum 1.5 in (0.22/in); downforce band 40-150 psi | `src/farmbench/engine/timing-curves.ts#planterDepthFactor`; `#downForceEstablishmentFactor` |
| FS25 rate | 214 L/ha is published metadata only ("provenance-only; not used for planted population") | `soybean.json` `fs25_reference_seed_rate`; `src/farmbench/tools/registry/observability.ts#getCropGuide` |
| Wet/frozen seedbed | Trafficability refusal with reason | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason` |
| Forced work | `trafficOverride` allowed but prices mud wear/fuel | `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState` |
| Cold soil | Warns, lowers predicted germination; refuses only at zero seed quality | `src/farmbench/tools/registry-work-order-planting.ts#plantingSeedbedAssessment`; `src/farmbench/engine/varieties.ts#germinationFactor` |
| Planter calibration | Overdue calibration -> seed error -> population thinned + uneven-emergence penalty | `src/farmbench/engine/machinery.ts#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`; `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Scouting before spray | No scouting read on a crop with a pest profile is refused with `SCOUT_REQUIRED` | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `src/farmbench/engine/application-constraints.ts#weedLadderCostOrdering` |
| PHI/REI | Blocking label reasons at booking; PHI at harvest downgrades to sample and records a violation | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Flowering spray near hives | Advisory `bloomSprayHiveRisk`; harvest bee hazard prices an insecticide at bloom | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk`; `#beeHazardYieldFactor` |
| No-till till refusal | `till` on a no-till field refused | `src/farmbench/engine/tillage-policy.ts#tillageConflictReason`, `#TILLAGE_FORBIDDEN_OPERATIONS`; `src/farmbench/tools/registry-work-orders.ts` |
| Mulch bonus | Soybean **is** in the set; only mulch before till pays | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` |
| Wrong combine settings | Concave/fan/ground-speed penalties, rotor cap 25%, cracked cap 0.5 | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` | source-verified |
| Header mismatch | 18% field loss + 5% dockage unless acknowledged | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`, `#HEADER_MISMATCH_LOSS_PCT` | source-verified |

## Evidence matrix

| Gate | Result |
|---|---|
| Each intervention changes persisted crop/soil state | Yes for seedbed, depth, downforce, calibration, spray, tillage, header and settings |
| Blocked work recoverable | Refusals leave state untouched and name an enabling tool; paused orders resume/cancel by published rules |
| Mulch credit handled by flags | Verified: soybean is included (the prompt's "do not assume" is answered yes) |
| No-till refuses till | Yes |
| 214 L/ha priced | No - metadata only. Machine fuel/hours come from `machinePhysicsForOrder`, not this rate |

## Findings

No new defect in this stage beyond SOY-13 (the prompt names `applyCombineLoss`, which does not exist; the live path is `combineLossFromSettings` inside `applyHarvestCompletion`).

## Verdict

Supported. Best and worst practices are priced; the FS25 214 L/ha figure is a guide value, not a settlement input.
