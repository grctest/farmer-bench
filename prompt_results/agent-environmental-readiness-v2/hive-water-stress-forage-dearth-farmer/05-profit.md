# Stage 5 — Profit

Question: does a fixed-seed hot dry period show a real honey and colony-health loss versus a
watered counterfactual?

**Answer: the mechanics make the loss real (honey gain halves, colony health and NAV fall, a
cheap refill avoids it), but there is no paired fixed-seed counterfactual that measures it, and
water does not affect honey grade — only quantity.**

Design intent (`lat.md`): `lat.md/enterprise-economics.md#Apiary quality` grades honey and prices
extraction/buyer channels; `lat.md/scoring.md` and `src/farmbench/engine/scoring.ts#computeNav`
assemble NAV from colony value and honey grade. No design doc links water to NAV.

## What works (static evidence)

- **source-verified** a dry colony produces half the nectar (`bees.ts:1303` × `water.nectarFactor
  = 0.5`) and loses 0.5 health/tick (`bees.ts:1339–1343`); honey gain also scales with health in
  `updateColony` (`bees.ts:418–423`), so health loss compounds the honey loss.
- **source-verified** the loss settles into value: `bees.ts:1550–1556` recomputes `valueCents`
  from population and health each tick, and `scoring.ts:805–806` sums colony `valueCents` into
  the apiary NAV bucket, read by `scoring.ts#computeNav` (1032). Harvest converts `honeyKg` into
  saleable pounds and inventory value (`tools/livestock/registry-apiary-harvest.ts:194–195,289`),
  so less nectar means less cash at sale.
- **source-verified** the remedy is affordable: `colonyWaterHaulCostCents` (2 c/L, ≤ 300 L per
  call, `bees.ts:97,159–163`) makes a full tank cost at most 600 cents, small against colony
  value; the once key lets it be repeated daily under a new id (`04-refill.md`).
- **source-verified** drought dearth is live (`DROUGHT_DEARTH_SEVERITY = 0.6`; `bees.ts:96,1111–1121,1273–1279`), so a hot dry seed genuinely stresses nectar even before water runs out.

## Gaps

- **source-verified + committed-artifact — [Medium]** no paired watered/dry lens:
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` (1613–1624) has
  bee lenses (`smoke-and-bees-farmer`, `bee-foraging-weather-farmer`,
  `hive-siting-environmental-hazards-farmer`, `winter-colony-survival-farmer`) but no
  `apiary_watered`/`apiary_dry` spec; `scenario.ts:790` opens with no colonies. The prompt's
  counterfactual is asserted from mechanics, never measured (F3).
- **source-verified — [Low]** the default 4 L reserve (`bees.ts:91`) means a mild or short hot
  spell may never stress a colony; without an explicit zero-water opening, the two arms can be
  identical.
- **source-verified — [Low]** water stress changes honey *quantity*, not grade: NAV's
  `honeyGradeCents` (`scoring.ts:662–668`) reads `colony.honeyGrade`, which water does not touch,
  so the grade-based quality adjustment understates the loss relative to a grade-based stress
  such as smoke taint.
- **not re-probed** no `--seed 1` run or counterfactual harness was executed; the operator forbids
  tests and live model providers. Conclusions here are static file/symbol evidence only.

## Fix

- Add an `apiary_watered`/`apiary_dry` lens to
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` with a hot-dry
  opening (drought armed, established colonies at `waterL: 0`), a multi-week horizon and a NAV
  metric pricing honey kg, colony `healthPct`/`valueCents` and haul cost; regenerate the reference
  artifact and publish the delta.
- Make the stress graded rather than a cliff (`03-stress.md`) so partial watering shows a partial
  profit delta, and stamp `waterL: 0` at establishment (`02-draw.md`) so the dry arm is explicit.

## Resolved since prior audit

Confirmed here: honey gain and colony health are settled from the water stress through the live
tick into NAV, so a watered colony genuinely out-produces a thirsty one under the mechanics. The
remaining work is measurement (the lens) and calibration (the cliff/flat draw), not wiring.

Evidence: **source-verified** mechanics; **committed-artifact** lens inventory; **not re-probed**
runtime and NAV deltas.
