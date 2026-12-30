# 03 — Treatment: `manage_bees treat`, efficacy and withdrawal

## What the design says

`lat.md/livestock.md` (Apiary) says treatment-window math lives in
`VARROA_TREATMENT_WINDOW_DAYS` (42) and `varroaTreatmentGrowthFactor`, which
returns 0 inside the window and 1 after it; the daily tick feeds elapsed
treatment days into `varroaGrowthFactor`. A treatment should reduce mites and
impose a withdrawal period that blocks honey harvest and sale.

## What the code does (source-verified)

- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`
  (`:567`) is routed by `manage_bees action=treat`
  (`registry-livestock-bees.ts:283`) and `manageBees`.
- Guards, in order: bee-chore labour (`beeChoreBlocked`); unknown colony;
  inactive colony; `miteTreatment` already active or withdrawal still running;
  **`honeyKg > 0 && !force` → `LABEL_VIOLATION`** (`:601`); then catalog
  product and inventory lot checks.
- On success: immediate knockdown
  `miteLevelAfterTreatment = round(miteLevel * (1 - mite_immediate_efficacy) * 1000) / 1000`
  (`:655`, `:676`), using catalog `mite_immediate_efficacy = 0.83`;
  `miteTreatment = { startedAtTick, startingMiteLevel, accumulatedMiteGrowth: 0,
  immediateKnockdownApplied: true }`; withdrawal
  `(mite_treatment_days + mite_post_treatment_withdrawal_days) * 4`
  (42 + 14 = 56 days, `:681-683`) stored in `honeyWithdrawalUntilTick`.
- The tick then suppresses growth through
  `varroaGrowthFactor({ treatmentElapsedDays })`
  (`bees.ts:1413-1424`, `apiary-quality.ts:121-152`) and at
  `elapsedTicks >= mite_treatment_days * 4` applies
  `startingMiteLevel * (1 - mite_cumulative_efficacy) + accumulatedMiteGrowth`
  and clears the treatment (`bees.ts:1524-1556`).
- Withdrawal gates harvest (`registry-apiary-harvest.ts:91-110`) and honey
  sale (`food-safety.ts:1060` / `registry-livestock-sales.ts:558`).

## Runtime probe (seed 1)

- Established colony at day 190 morning, forced mite load `0.200`, 1 dose:
  `manage_bees action=treat` → `OK`, `miteLevelAfterTreatment 0.034`,
  `withdrawalDays 56`, `treatmentDays 42`, `immediateEfficacyPct 83`,
  `cumulativeEfficacyPct 92`.
- Mite load stays at `0.034` for the whole 42-day window, then at the tick
  `elapsedTicks = 168` the cumulative knockdown lands at `0.01664`
  (expected 0.016 + one growth tick, see finding below). At day 240 the colony
  is `0.171` vs untreated `0.592`.
- Withdrawal guard: harvest and `sell_product` return
  `HONEY_WITHDRAWAL_ACTIVE` / are blocked until the 56-day clock clears.
- **Non-forced path after harvest:** harvest at day 150 evening removed
  3.15 kg → 6 lb lot but left `0.424 kg` (`Math.floor` kg→lb at
  `registry-apiary-harvest.ts:149`). `manage_bees action=treat` without `force`
  returned `LABEL_VIOLATION: "remove or harvest honey supers before treatment"`.
  A next-day harvest returned `INSUFFICIENT_INVENTORY` (0 lb available), so the
  residual cannot be cleared.

**Verdict: the treatment itself works; the normal (non-forced) path is
effectively unreachable mid-season.**

## What works

- Efficacy, treatment window, cumulative knockdown, withdrawal clock and the
  labour/inventory cost chain all settle real state.
- The `get_bee_treatment_guard` read matches the treatment state
  (`inWithdrawal`, `withdrawalDaysRemaining`, `honeySaleBlocked`).

## What is broken or missing for an AI agent

1. **Non-forced treatment is unreachable after any harvest.** `harvestApiaryHoney`
   floors to whole pounds, leaving a fractional kg residue; `manageBeesTreat`
   refuses any `honeyKg > 0` unless `force: true`. A mid-season agent is pushed
   into the forced-treatment path (condemnation + standing hit) even after it
   harvested its supers. Probe: 0.424 kg residual, no second-day harvest.
2. **One tick of growth is added on top of the cumulative knockdown.**
   `varroaGrowthFactor` returns 1 once `elapsedDays === treatmentDays`
   (`apiary-quality.ts:133`) and `bees.ts` applies the cumulative knockdown on
   the same tick (`:1541`), so `accumulatedMiteGrowth` for the final day is
   added back. Measured end load `0.01664` instead of `0.016`.
3. None of the prompt-cited catalog mite fields are dead: all six are read.

## Fixes

- In `harvestApiaryHoney` (`registry-apiary-harvest.ts:149`) round to the
  nearest pound once the remainder is below a small threshold, or allow an
  explicit "clear supers" that zeroes the residual; alternatively in
  `manageBeesTreat` gate on a real super threshold (e.g. `honeyKg >= 0.5`
  ≈ 1 lb) instead of `honeyKg > 0`.
- In `bees.ts:1541`, skip the day's growth on the tick that applies the
  cumulative knockdown, or clamp the elapsed days passed to
  `varroaGrowthFactor` to `Math.min(elapsedDays, treatmentDays - epsilon)`.
