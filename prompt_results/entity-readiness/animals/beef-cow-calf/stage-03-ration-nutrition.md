# Stage 3 — Ration and nutrition: good and bad

## Scope

Hay + mineral-mix at 12 kg feed and 50 L water per head per day, with silage
and cattle-grain substitutes; unbalanced ration, ration-switch shock, water
restriction; intake changes body condition; thin cow fails the breeding BCS gate.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Ration definition | `livestock-ration.ts#SPECIES_RATIONS.beef_cow_calf = { required:['hay','mineral-mix'], substitutes:['silage','cattle-grain'] }`. | source-verified |
| Scoring | `livestock-ration.ts#evaluateRation` returns `outputMultiplier` 1 (complete), 0.7 (substitute-only), 0.45 (missing lines), and `FORBIDDEN_COMPONENT` for sheep-only traps. | source-verified |
| Live consumption | `livestock-husbandry.ts#herdDiscipline` calls `evaluateRation` on `herd.feedLot.components` and folds `outputMultiplier` into `gainMultiplier`/`yieldMultiplier`, with `notice` on missing lines. Called from `livestock-tick.ts#advanceHerdForTick` each tick. | source-verified |
| Ration switch shock | `livestock-ration.ts#rationSwitchPenalty` is live in `herdDiscipline` (acidosis health penalty while a switch settles). | source-verified |
| Feed need | `animal.daily_feed_kg_per_head = 12` (`animals.json`); `baselineNeedPerHead = 12 / 4` per tick, with winter top-up from stored hay/silage. | source-verified |
| Water need | `daily_water_l_per_head = 50` (`animals.json`); `waterNeedPerHead = 50/4` per tick scaled by drought multiplier (`livestock-tick-helpers.ts`). | source-verified |
| Intake → condition | `herdSufficiency` derives `nextHealthPct`/`conditionScore` from feed/water sufficiency and `hazardHealthPenalty`; `finalizeHerdTick` applies `adjustedHealthPct` before condition is derived. | source-verified |
| Breeding BCS gate | `breedLivestock` computes `readinessCondition` from `herd.conditionScore ?? conditionScoreFromHealth(healthPct)` and refuses with `BREEDING_NOT_READY` when below `BREEDING_WINDOWS.cow.minConditionScore = 2.5`. | source-verified |
| Grain-only / hay-only | `evaluateRation` marks missing required lines; `outputMultiplier 0.45` and `0.7` for substitutes. | source-verified |
| Mineral programme | `livestock-nutrition.ts` mineral reserves and `mineralBalancingDose`; `manage_livestock action=minerals` exposes the read/balance surface. | source-verified |

## Observations

- Water demand is **not** scaled by heat in `herdSufficiency` (fixed 50 L/day ×
  drought factor). `sizeWater` is heat-aware only where a trough-space
  calculation is supplied; it does not raise the drinking requirement on a heat
  event. This is an intentional simplification but worth noting against the
  prompt's "50 L/day water sustained through a heat event" check: the base 50 L
  is sustained only to the extent the reserve covers it; there is no heat uplift.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed | pass (`manage_livestock action=feed/water/minerals`) | source-verified |
| Reachable | pass (feed lots, mineral stock, water source) | source-verified |
| Executed | pass (`advanceHerdForTick` → `herdDiscipline` → `evaluateRation`) | source-verified |
| Effective | pass (ration score → gain/yield/health; BCS gate live) | source-verified |
| Observable / recoverable | pass (incomplete-ration notices, mineral deficiency flags) | source-verified |
| Settled / durable | pass (reserve draw posted to ledger) | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified as implemented.

