# Gate 2 — Immediate and stateful

**Gate verdict: Pass for the first mutation on every reachable path, with one exception: late seeding produces no priced first effect in the default zoned path.**

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `plant_field` (whole-field/zoned), `harvest_field`, `manage_forage schedule`, `sell_forage`, `terminate_work_order` |
| Registration/availability predicate | Phase-gated `M/A/E`; no domain prerequisite for forage tools (`registry.ts#availableToolsForState`) |
| Handler | `applyPlantCompletion` / `plantZone`; `applyHarvestCompletion` / `harvestZone`; `applyForageWorkOrderCompletion` |
| Engine mutation | Plant writes `field.cropStand` (whole-field) or `zone.cropStand` (zoned) with `valuation`, `yieldPotentialPerAcre`, `cumulativeQuality: 1`. First harvest writes either a reset stand (whole-field perennial) or `standStatus: 'fallow'` with `cropStand` removed (zoned non-flower). Mow writes a `ForageFieldRecord` (`status:'curing'`) and stamps `field.lastForageCutYearIndex`. Bale mints a `ForageLotRecord` + `hay` inventory lot. |
| Scheduler/Night caller | Work-order completion hooks run the mutations; `advanceForageNight` cures/spoils at Night (`labor-system.ts:536`) |
| Persisted state | `cropStand` (stage, gdd, cumulativeQuality, valuation), `forage.fields/lots`, inventory lot, `lastForageCutYearIndex` |
| Observation/alert | Field status stand stage/GDD; `forageAlerts` ready/rain/combustion |
| Recovery action | none needed for the first effect; see gate 7 |
| Buyer/disposal gate | not yet; see gate 8 |
| Ledger/NAV settlement | seed expense at dispatch; no immediate ledger move for stand quality |
| Exact source symbols | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-zones.ts#plantZone`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestFieldChanges`; `src/farmbench/engine/forage.ts#beginForageCut`, `#baleForage` |
| Evidence class | source-verified |

## Scenario results

| Scenario | First persisted effect | Verdict |
|---|---|---|
| Baseline: seed alfalfa in the Aug 10–Sep 10 window on time | `cropStand` created (zoned: on each planted zone) with `stage:'planted'`, `gddTarget:1000`, `plantingFitness` from the planting slope | Pass |
| Late seed past day 250 | Whole-field: `plantingFitness × 0.7` and `alfalfaEstablishmentFactor.lateFactor` (`max(0.8, 1-(day-250)*0.005)`). Zoned: only the generic slope; the 0.7 void and late establishment factor are absent (`createZonedPlantingWorkOrder` never calls them) | **Partial** |
| Skip one mature cut | No mutation; `cropStand` stays `mature` with its accumulated `cumulativeQuality`; days-delayed keeps growing | Pass (stateful omission) |
| Late cut | `daysDelayed` prices `alfalfaForageQuality` at harvest; `forageMaturityFeedFactor` only whole-field | Pass whole-field / Partial zoned |
| Rain on windrow (forage loop) | `rainHits` and `qualityPct` decrease in the persisted windrow record (`cureWindrowDay`) | Pass |
| Wet bale 18–22% | Persisted lot carries `combustionRiskPct > 0`, `hayGrade` capped by `baleMustinessGradeCap` | Pass |
| Machine misuse | Activation refused before mutation (`IMPLEMENT_INCOMPATIBLE`); no state change | Pass (refusal) |
| Stand thinning | Whole-field: `managementQuality` includes `alfalfaStandAgeFactor` each tick, folding into `cumulativeQuality`; zoned: no stand-age term | Partial |

## Notes

- The bale loop's first effect is a real lot (`quantityKg` integer, `valueCentsPerKg`, `storageQuality` record), so the wet-bale hazard is persisted, not a label.
- A zoned alfalfa stand's first harvest removes the stand, which is itself a material persisted mutation (see gate 5 and finding C1).
