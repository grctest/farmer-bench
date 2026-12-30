# Stage 5 — Enterprise interaction

## Scope

Verify the input's effect reaches yield, quality or herd state at the right stage and that dependent reads consume persisted truth rather than the caller's claimed application.

## Verdict

**Fully functional.** A completed spray's persisted effect (efficacy, pest/disease pressure, weed seedbank, spray damage, carryover) reaches the agronomy quality/yield path and the harvest/quality settlement; dependent reads rebuild from `state.workOrders` and field state, never from caller claims.

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Effective | Pest quality is a function of the persisted spray and resistance state | `agronomy.ts` `fieldPestQuality` (line 1047) called with `recentTargetedSpray = sprayControlRecently(...)` | source-verified | Pass |
| Effective | Spray efficacy multiplier is read from the last completed spray, not caller input | `sprayEfficacyForField` (`agronomy-spray-efficacy.ts`) over `state.workOrders` | source-verified | Pass |
| Effective | Weed seedbank and carryover feed yield | `soilMemoryYieldFactor` (`yield.ts:384`); agronomy yield multiplier (`agronomy.ts:1867`) | source-verified | Pass |
| Effective | Fungicide value is limited to the susceptible window | `diseaseWindowSprayValue`; `crop-zones.ts#sprayControlRecently` guild match | source-verified | Pass |
| Effective | Harvest settlement credits only sprays inside the current stand/flowering window | `crop-completion-harvest.ts#completedHarvestSprays` | source-verified | Pass |
| Effective | Pest settlement economics consume the result, not a caller label | `pests.ts#pestSettlementEconomics`; `pestCropValueCentsPerAcre` | source-verified | Pass |
| Effective | Resistance is rebuilt from completed work orders | `agronomy.ts#fieldMoaResistance` → `resistanceFactorAfterSpray` | source-verified | Pass |
| Effective | Beneficials are removed by a broad-spectrum insecticide from persisted state | `applySprayWorkOrderCore` `survivingBeneficials` filter; `agronomy.ts` beneficial factor | source-verified | Pass |
| Observable | Dependent reads expose the persisted spray record | `buildObservation` `sprayResistance` (`observe.ts:4807` and `:1254`) | source-verified | Pass |
| Settled | The effect persists across tick/phase/year | field state survives `runTick`; agronomy decays and year resets | source-verified | Pass |

## Trace

- **Field → quality.** `agronomy` calls `fieldPestQuality(seed, day, fieldId, cropId, daysPlanted, recentTargetedSpray, recentMechanicalWeeding, …)` where `recentTargetedSpray = sprayControlRecently(state.workOrders, field.id, clock.ticks, profile.kind)`. The resulting `pestQuality` is written into the stand's quality ledger and blended geometrically into crop quality; yield scales with quality.
- **Field → yield.** `soilMemoryYieldFactor` uses `weedSeedbank` (`1 - 0.15·weed`) and `herbicideCarryover` (`1 - 0.10·carryover`). `agronomy.ts` applies `1 - min(0.5, sprayDamage)`.
- **Harvest.** `applyHarvestCompletion` consumes `completedHarvestSprays` and pest settlement (`pestSettlementEconomics`) to price the harvest; the settled profile id is state-derived.
- **No caller claims.** The spray effect is stamped on the work order by the handler and read back from `state.workOrders` by agronomy; a caller cannot supply an efficacy, resistance or quality value after the fact.

## Findings touching this stage

None specific; F-CP2 affects when stock is considered stale, not whether a persisted application reaches the crop.
