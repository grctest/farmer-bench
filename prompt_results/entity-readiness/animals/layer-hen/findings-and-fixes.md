# Findings and fixes - layer hen

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift). All findings are source-verified unless marked otherwise. No runtime probe was run.

## Summary

| ID | Severity | One line |
|---|---|---|
| LH-F01 | High | Registering a mature layer flock suppresses eggs for 126 days |
| LH-F02 | Medium | Heat reduces intake and raises mortality but never reduces lay rate |
| LH-F03 | Medium | Layer chick placement does not reset the herd age clock |
| LH-F04a | Medium | Forced molt has a recoverable dip but no post-molt production rebound |
| LH-F08b | Medium | Natural HPAI does not itself order a standstill/control zone/depopulation |
| LH-F10 | Medium | Poultry batch `birdCount` is not reconciled with herd `head` after mortality |
| LH-F05 | Low | Documented 1.8 kg layer market weight vs source 2.0 kg |
| LH-F06 | Low | `survivorsAfterDays` has no live caller (advisory re-export) |
| LH-F07 | Low | Stale comment/prompt claim that no natural poultry HPAI draw exists |
| LH-F09 | Low | Egg collect path ignores active withdrawal (sale gate still blocks) |

## LH-F01 - Registering a mature flock suppresses eggs for 126 days (High)

- Where: `src/farmbench/engine/poultry.ts#registerPoultryCycle` seeds a `laying` batch with `placementDay = clock.day`; `#layerAgeFactor` returns 0 for `ageDays < PULLET_REARING_DAYS`; `#layerProductionFactor` then returns `multiplier: 0`.
- Impact: `manage_poultry action=register` is the documented way to unlock incubation, lighting and molt, but it zeroes egg output for 126 days on a flock bought at point of lay (purchase age 126). An unregistered flock keeps the generic 0.85/head/day accrual, so the "correct" action is economically punished.
- Fix: backdate the seed batch placement by `PULLET_REARING_DAYS` (or add `ageDays` to `PoultryBatchState` and prefer it in `#layerAgeFactor`), and return the derived lay start in the register response.
- Positive regression: buy 60 layers, register, advance 7 days -> egg units > 0.
- Negative regression: a freshly hatched cohort stays at 0 lay until 126 days from placement.

## LH-F02 - Heat does not reduce lay (Medium)

- Where: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` layer branch; heat is consumed in `src/farmbench/engine/livestock-tick.ts` for intake/mortality only.
- Fix: pass `heatFactorForHerd(...).factor` into the layer production multiplier.
- Positive regression: heatwave day -> fewer egg units than a temperate day at equal health.
- Negative regression: tMax <= 25C -> unchanged.

## LH-F03 - Layer placement does not reset age (Medium)

- Where: `src/farmbench/engine/poultry.ts#placeChicks` resets `daysSinceBirth`/`avgWeightKg` for broilers only; `cullClassForHerd` for layers uses `herd.daysSinceBirth`.
- Fix: reset or cohort-scope the age for layers; make `cullClassForHerd` use per-batch ages.
- Positive regression: place young chicks into a 450-day herd -> cull class no longer `spent_hen` from the old age alone.
- Negative regression: an aged flock without placement remains `spent_hen`.

## LH-F04a - Molt does not rejuvenate (Medium)

- Where: `src/farmbench/engine/poultry.ts#startForcedMolt`, `#advanceLayerProgramNight`, `#layerAgeFactor`.
- Fix: persist a post-molt curve reset (e.g. `layCurveStartOrdinal` or a `moltCount` offset in the age factor).
- Positive regression: post-molt multiplier exceeds the pre-molt one after 45 days.
- Negative regression: no molt -> identical curve.

## LH-F08b - Natural HPAI does not order a standstill (Medium)

- Where: `src/farmbench/engine/livestock-disease.ts` (natural draw) vs `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (requires an active order/reason).
- Fix: order the standstill (control zone, depopulation eligibility) when HPAI is drawn, or emit a high-severity notice with the enabling tool and persist the order.
- Positive regression: HPAI drawn -> control zone stamped, sale blocked, depopulation plan available.
- Negative regression: no HPAI -> no order.

## LH-F10 - Batch birdCount not reconciled (Medium)

- Where: `src/farmbench/engine/livestock-tick.ts` mortality path vs `src/farmbench/engine/poultry.ts#layerProductionFactor`, `#eggLotGrade`; no poultry invariant in `src/farmbench/engine/state/invariants-livestock.ts`.
- Fix: decrement batch counts on losses and add an invariant `sum(batch.birdCount) <= herd.head`.
- Positive regression: 10% mortality -> batch count follows.
- Negative regression: placement increments once.

## LH-F05 - Weight drift (Low)

- Where: `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.layer` (`marketWeightKg: 2`, `matureWeightKg: 2`) vs the prompt's 1.8/2.0.
- Fix: correct the prompt/doc or the curve, keeping market and mature weights distinct.

## LH-F06 - Advisory helper (Low)

- Where: `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`; no caller outside its module.
- Fix: none required; document it as advisory or remove the re-export if unused.

## LH-F07 - HPAI documentation drift (Low)

- Where: comment in `src/farmbench/engine/livestock-reportable.ts#insideControlZone`; prompt closing caveat.
- Fix: point the comment at `livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK` and update the prompt.

## LH-F09 - Egg collect ignores withdrawal (Low)

- Where: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (milk-only withdrawal block).
- Fix: apply `checkLivestockSaleAllowed` to eggs or stamp the lot.
- Positive regression: withdrawal-active flock -> collect rejected/stamped.
- Negative regression: clean flock unchanged.
