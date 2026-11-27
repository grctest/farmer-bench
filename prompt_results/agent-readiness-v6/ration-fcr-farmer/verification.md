# Verification — ration and FCR farmer

## What was run

No application execution: no `bun test`, no check chain, no CLI command, no dispatcher probe, no live provider. **Runtime behavior is not re-probed.** Findings are **source-verified**; reference statements are **committed-artifact**/**historical**.

## Source-verified checks

| Check | Result | Citation |
|---|---|---|
| Registry uniqueness / visibility / schemas | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher validation, alias normalization, idempotency | Pass | `dispatcher.ts:832,1416-1438`; `tool-validation.ts:39`; `registry-types.ts:325` |
| Livestock-only gate on `mix_tmr`/`sell_product` | Pass | `registry.ts#availableToolsForState:701-732` |
| Per-component lot debits and consumed receipt | Pass (RF-01 closed) | `tools/livestock/registry-livestock.ts:588-660,751` |
| `evaluateRation` reaches gain/health | Pass | `livestock-husbandry.ts#herdDiscipline:290` |
| Mineral balancing has production callers | Pass (RF-06 closed) | `livestock-nutrition.ts:129`; `registry-livestock-followups.ts:656` |
| All-outlet sale gate | Pass | `livestock-sale-gate.ts#livestockSaleGate:274` |
| FCR scoreboard consumers | Fail (RF-04) | `livestock-ration.ts:1309,1321` |
| Ingredient hazard catalog coverage | Fail (RF-03) | `livestock-depth.ts:205-240` |
| FCR counterfactual | Fail (RF-02) | `lifecycle-drivers-environmental.ts:812` |

## Symbol status

All section-4 named symbols for this prompt resolve in current source, including `SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `thermalBandsForDay`, `heatIntakeFactor`, `sizeWater`, `rationSwitchPenalty`, `assessBunkSpace`, `SPECIES_LIFECYCLE_BASELINES`, `feedForGainKg`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `waterFreezeFraction`, `reserveQualityReport`, `reserveCoverageDays`, `conditionDrift`, `dailyMortality`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`, `assessFeedHazard`, `feedHazardHealthFactor`, `feedHazardTrigger`, `mineralBalancingDose`, `supplementMinerals`, `assessCopperPoisoning`, `applyCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`, `setForageBudget`, `forageCoverDays`, `applyForageWorkOrderCompletion`, `forageToolEntries`, `consumeInventoryQuantity`, `livestockSaleGate`, `buildObservation`, `herdDecisionProjection`, `noticeEnablingTool`, `namedDeadlines`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`. No absent symbol recorded.

## Limitations

- Source-only analysis can establish advisory-only scoreboards; it cannot establish profitable feed conversion over a season.
- Filesystem reads intermittently returned `Input/output error`; every cited line was re-read until clean. No claim rests on a failed read.
