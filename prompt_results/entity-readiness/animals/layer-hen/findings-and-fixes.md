# Findings and fixes - layer hen

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift). All findings are source-verified unless marked otherwise. No runtime probe was run.

## Summary

| ID | Severity | One line |
|---|---|---|
| LH-F01 | High | Registering a mature layer flock suppresses eggs for 126 days |
| LH-F02 | Medium (invalidated) | Heat reduces intake and raises mortality but never reduces lay rate |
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
- Re-verified: `src/farmbench/engine/poultry.ts:147-164` (seed stamps placement today), `:486-504` (age factor 0 below 126), `:507-535` (multiplier consumed by `productUnitsPerHead`) - source-verified.

## [INVALIDATED] LH-F02 - Heat does not reduce lay (Medium)

- Where: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` layer branch; heat is consumed in `src/farmbench/engine/livestock-tick.ts` for intake/mortality only.
- Fix: pass `heatFactorForHerd(...).factor` into the layer production multiplier.
- Positive regression: heatwave day -> fewer egg units than a temperate day at equal health.
- Negative regression: tMax <= 25C -> unchanged.
- Invalidated (source-verified): the layer branch receives `yieldMultiplier`, and `effectiveYieldMultiplier` already multiplies the heat-derived `thermalFactor` (`heatFactorForHerd` when `tMaxC >= 32`) at `src/farmbench/engine/livestock-tick.ts:876-883`, passed to `productUnitsPerHead` at `:1584`; unmanaged layers additionally get `heatIntakeFactor(tMaxC)` at `:836-839`. A hot spell therefore reduces egg units through the existing multiplier, so no code change is required.

## LH-F03 - Layer placement does not reset age (Medium)

- Where: `src/farmbench/engine/poultry.ts#placeChicks` resets `daysSinceBirth`/`avgWeightKg` for broilers only; `cullClassForHerd` for layers uses `herd.daysSinceBirth`.
- Fix: reset or cohort-scope the age for layers; make `cullClassForHerd` use per-batch ages.
- Positive regression: place young chicks into a 450-day herd -> cull class no longer `spent_hen` from the old age alone.
- Negative regression: an aged flock without placement remains `spent_hen`.
- Re-verified: `src/farmbench/engine/poultry.ts:375-385` (broiler-only reset) and `src/farmbench/engine/livestock-cohorts.ts:1516-1527` (layer cull reads herd age) - source-verified.

## LH-F04a - Molt does not rejuvenate (Medium)

- Where: `src/farmbench/engine/poultry.ts#startForcedMolt`, `#advanceLayerProgramNight`, `#layerAgeFactor`.
- Fix: persist a post-molt curve reset (e.g. `layCurveStartOrdinal` or a `moltCount` offset in the age factor).
- Positive regression: post-molt multiplier exceeds the pre-molt one after 45 days.
- Negative regression: no molt -> identical curve.
- Re-verified: `src/farmbench/engine/poultry.ts:429-463`, `:636-684` (45-day recovery only restores shell quality), `:486-504` (age curve never resets) - source-verified.

## LH-F08b (Medium, scope corrected) - Natural HPAI does not order a standstill

- Where: `src/farmbench/engine/livestock-disease.ts` (natural draw) vs `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (requires an active order/reason).
- Fix: order the standstill (control zone, depopulation eligibility) when HPAI is drawn, or emit a high-severity notice with the enabling tool and persist the order.
- Positive regression: HPAI drawn -> control zone stamped, sale blocked, depopulation plan available.
- Negative regression: no HPAI -> no order.
- Correction (source-verified): the natural draw (`src/farmbench/engine/livestock-disease.ts:323-337`) already blocks sale through `herdQuarantined` (`src/farmbench/engine/livestock-sale-gate.ts:465-474`) and already satisfies `depopulationPlan`'s standstill test because `standstillStatus` reads the persisted disease (`src/farmbench/engine/livestock-reportable.ts:285-309`, `:329-351`) once a reason is given. What is genuinely missing is the explicit order that stamps `controlZoneMiles`/`standstillRadiusMiles` - `orderStandstill` is the only writer (`livestock-reportable.ts:200-269`) - so neighbouring flocks are not put in a control zone. The fix should target that gap, not depopulation eligibility.

## LH-F10 (Medium, scope corrected) - Batch birdCount not reconciled

- Where: `src/farmbench/engine/livestock-tick.ts` mortality path vs `src/farmbench/engine/poultry.ts#layerProductionFactor`, `#eggLotGrade`; no poultry invariant in `src/farmbench/engine/state/invariants-livestock.ts`.
- Fix: decrement batch counts on losses and add an invariant `sum(batch.birdCount) <= herd.head`.
- Positive regression: 10% mortality -> batch count follows.
- Negative regression: placement increments once.
- Correction (source-verified): there IS a poultry invariant, `validatePoultryCycle` (`src/farmbench/engine/state/invariants-livestock.ts:249-294`), but it validates bounds/ids/phases and the broiler age stamp, not `birdCount` against `herd.head`. The stale count is read by `eggLotGrade` (`src/farmbench/tools/livestock/registry-livestock.ts:1135-1147`) and `eggShellQualityMultiplier` (`registry-livestock-sales.ts:229-249`) - not by `poultryFlockObservation` or molt eligibility as originally stated.
- Improved fix: a canonical apportionment helper already exists - `withUpdatedBatchCounts` in `src/farmbench/engine/livestock-value.ts:90-134`, reached through `removeHeadAndValue`. `updateLivestock` calls `removeHeadAndValue` only to read `valueCents` and discards the returned herd (`src/farmbench/engine/livestock.ts:334-338`). Propagate the returned `poultryCycle`/`cohorts` as well, then add the `sum(batch.birdCount) <= herd.head` invariant to `validatePoultryCycle`. Regression: a sale and a mortality tick must both apportion the same way, and placement must still raise both once.

## LH-F05 - Weight drift (Low)

- Where: `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.layer` (`marketWeightKg: 2`, `matureWeightKg: 2`) vs the prompt's 1.8/2.0.
- Fix: correct the prompt/doc or the curve, keeping market and mature weights distinct.
- Re-verified: `src/farmbench/engine/livestock-growth.ts:123-134` has both weights at 2.0 - source-verified.

## LH-F06 - Advisory helper (Low)

- Where: `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`; no caller outside its module.
- Fix: none required; document it as advisory or remove the re-export if unused.
- Re-verified: definition `calibrated-livestock.ts:163-172`, only internal caller `cohortSurvivorProjection` at `:185`, and that function is only re-exported by `livestock.ts:4-9` - source-verified.

## LH-F07 - HPAI documentation drift (Low)

- Where: comment in `src/farmbench/engine/livestock-reportable.ts#insideControlZone`; prompt closing caveat.
- Fix: point the comment at `livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK` and update the prompt.
- Re-verified: `livestock-reportable.ts:134-137` still says the consumer deliberately does not introduce a natural poultry HPAI draw, while `livestock-disease.ts:30-32` declares `POULTRY_HPAI_ANNUAL_RISK` and `:305-337` draws it - source-verified.

## LH-F09 - Egg collect ignores withdrawal (Low)

- Where: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (milk-only withdrawal block).
- Fix: apply `checkLivestockSaleAllowed` to eggs or stamp the lot.
- Positive regression: withdrawal-active flock -> collect rejected/stamped.
- Negative regression: clean flock unchanged.
- Re-verified: the withdrawal block is inside `if (herd.speciesId === 'dairy_cow' && productId === 'milk')` at `registry-livestock.ts:1605-1624`; eggs fall through to lot creation - source-verified.

## New findings (enhancement pass)

### NEW-01 - Molt can be bought repeatedly and has no cooldown (Medium)

- Evidence class: source-verified.
- Where: `src/farmbench/engine/poultry.ts#startForcedMolt` (`:429-463`), `#layerProductionFactor` (`:524-531`), `#advanceLayerProgramNight` (`:667-683`), `#poultryFlockObservation` (`:860-867`); tool `manage_poultry action=molt` in `src/farmbench/tools/registry/poultry.ts:217-227`.
- Why: `startForcedMolt` only requires a batch whose phase is `laying`. A molting batch keeps phase `laying` (only `moltDay`/`moltYearIndex` are written), so a second call charges `MOLT_COST_CENTS` (2,500) again and rewrites `moltDay`, restarting the 45-day 0.15 lay suppression. `poultryFlockObservation` reports `daysToMolt: 0` for any laying flock and advertises `manage_poultry action=molt` whenever no recovery is running, steering an agent into paying again.
- Fix: reject with `ALREADY_MOLTING` when `batch.moltDay` is set or when `MOLT_RECOVERY_DAYS` has not elapsed since the last molt; derive `daysToMolt` from the age curve instead of returning 0 for every laying flock.
- Positive regression: a second molt call during recovery is rejected and posts no ledger entry.
- Negative regression: the first molt still charges 2,500 once and clears after exactly 45 days.

### NEW-02 - Light program only reaches the first batch (Low)

- Evidence class: source-verified.
- Where: `src/farmbench/engine/poultry.ts#setLayerLightProgram` (`:395-426`) uses `findIndex(batch => phase === 'laying' || phase === 'rearing')`; `manage_poultry action=light` accepts no batch id (`src/farmbench/tools/registry/poultry.ts:196-216`).
- Why: once a herd has more than one active batch (e.g. a seeded laying batch plus a placed cohort, or two hatches), every later batch keeps the 12-hour default forever - repeated calls always hit the first match - and the low-light alerts keep firing for the unreachable batches.
- Fix: accept an optional `batchId`, or apply the hours to every `laying`/`rearing` batch and return the updated ids.
- Positive regression: two laying batches both report 14 h after one call.
- Negative regression: unknown `batchId` is rejected; single-batch behaviour is unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| LH-F01 | Confirmed (High) |
| LH-F02 | Invalidated - heat already reaches egg units through `effectiveYieldMultiplier` |
| LH-F03 | Confirmed (Medium) |
| LH-F04a | Confirmed (Medium) |
| LH-F08b | Corrected (Medium) - sale block and depopulation already work; control-zone order is the gap |
| LH-F10 | Corrected (Medium) - poultry invariant exists but not the head reconciliation; canonical apportionment helper exists |
| LH-F05 | Confirmed (Low) |
| LH-F06 | Confirmed (Low) |
| LH-F07 | Confirmed (Low) |
| LH-F09 | Confirmed (Low) |
| NEW-01 | New (Medium) |
| NEW-02 | New (Low) |

Counts: confirmed 7, corrected 2, invalidated 1, new 2.

Fix collision check: LH-F01 and LH-F03 both touch the herd/clock age seam; applying both is consistent only if the layer age is cohort-scoped (LH-F03's second option) rather than reset herd-wide, otherwise a placed young cohort would hide a genuinely aged flock. LH-F10's fix reuses the removal apportionment already used by sales, so it cannot regress the sale paths.
