# Stage 5 — Wear

Question: is cold-season wear genuinely doubled rather than flat?

## What works

- **source-verified** `COLD_WEAR_MULTIPLIER` is exported as `4` (`machinery.ts:167`) and applied in
  the Night pass as `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) *
  (1 + fuelQualityUpliftPct(machine))` before `applyMachineWear`
  (`machinery-system.ts:438-440,518`).
- **source-verified** `applyMachineWear` (`machinery.ts:265-295`) computes
  `baseWear = hours * wearFactor * 0.1`, multiplies by `weatherWearMultiplier` and the loader
  overload uplift, caps the tick at 5 condition points, and recomputes resale through
  `withRecomputedResale`, so the wear is priced in NAV and in later repair quotes.
- **source-verified** the uncommitted remediation adds no change to this ratio; the constant is
  present in HEAD (`git show HEAD:src/farmbench/engine/machinery.ts`, line 164).

## Gaps

- **source-verified** the advertised 4× is really 8×: the warm branch is a bare `0.5`, so
  freezing/warm = 4 / 0.5. No `WARM_WEAR_MULTIPLIER` exists. (Previous finding F2 still present.)
- **source-verified** the same unnamed `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` is duplicated in
  three settlement paths: machinery Night (`machinery-system.ts:439`), TMR mixing
  (`tools/registry/inputs.ts:997`) and dairy milking (`tools/livestock/registry-livestock.ts:1840`).
- **source-verified** cold wear stacks with frozen-ground wear: `applyMachineWear` multiplies by
  `weatherWearMultiplier`, which returns `FROZEN_WEAR_MULTIPLIER` (1.6) below 2 °C
  (`machinery.ts:161-201`). A freezing pass is therefore `4 × 1.6 = 6.4` against a warm `0.5 × 1`,
  i.e. up to **12.8×**, for the same physical cold condition counted twice.
- **source-verified** neither 4 nor 0.5 has a calibration entry or a stated rationale; the constant's
  doc comment only says "Extra wear multiplier applied to cold-season work".
- **source-verified** the multiplier is not conditioned on `winterDiesel`: winter fuel protects
  starts and cold-soak but not the 4× work wear. That may be intended, but it is undocumented.
- Idle machines in the cold take only the separate cold-soak loss, not the work multiplier, because
  the wear branch requires a bound order with hours.

## Fix

- `src/farmbench/engine/machinery.ts`: publish `WARM_WEAR_MULTIPLIER = 0.5` (or change it to 1 if
  warm work should be the baseline) and use it in all three call sites; rename
  `COLD_WEAR_MULTIPLIER` to the actual relative factor (8) or correct the warm branch to 1.
- Decide one cold-wear authority: either the season multiplier or the frozen-ground
  `weatherWearMultiplier`, not both; if both are intended, document the composition and cap it.
- Register calibration claims for the cold and warm wear factors.
