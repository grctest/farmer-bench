# Stage 5 - Profit

Does a fixed-seed season show a real revenue difference between maintained and short-day
lighting, with molt correctly suppressing output?

**Verdict: REAL REVENUE DIFFERENCE REACHABLE; NO PAIRED LENS.**

## Mechanism

On the same seed, flock and day:

- 8-10 h light gives `lightFactor = 0`, 12 h gives 0.5, 14 h gives 1
  (`src/farmbench/engine/poultry.ts#layerLayMultiplier`, lines 647-651). A 12 h programme
  therefore halves egg accrual against a 14 h programme.
- A molting batch contributes 0.15 instead of the multiplier for 45 days
  (`layerProductionFactor`, line 707; `MOLT_RECOVERY_DAYS = 45`).
- Egg units convert to dozens at collection and are valued at
  `EGG_CENTS_PER_DOZEN` (`src/farmbench/engine/automation-effects.ts`, line 69; fallback
  320), minted as a lot by `collect_eggs` (`species-husbandry.ts`, lines 400-430) and
  valued in NAV by `computeNav`.

So the revenue ordering short-day < maintained < maintained-without-molt is real and source
grounded. The exact cash delta depends on flock size, age, shell quality, housing grade and
market day and is **not re-probed**.

## Why it is not measurable out of the box

There is no paired lens that runs the same seed with two light programmes and publishes the
delta. Because lighting is free (LPE-01), the profit-maximising policy is simply 14-18 h, so
the comparison has little economic tension; a proper lens would need a lighting cost and a
molting decision. This is LPE-07.

## Molt economics

Forced molt costs 2,500 cents (`MOLT_COST_CENTS`, line 43), suppresses lay to 0.15 for 45
days, and returns +4 shell quality over recovery. Whether it pays depends on the price of
eggs versus the lost lay days; no report computes that break-even, and the status tool does
not show it.

## Caveats

- Egg revenue at collection is an inventory value, not cash; the cash arrives on sale
  (`sell_spot`/direct paths) and the automation path credits `livestock_sales` rather than
  cash.
- Floor-egg losses between collections can erase much of the lay gain; the age, litter and
  warmth terms are priced by `floorEggDegradationFor` (`poultry.ts`, lines 731-766).

## References

- `lat.md/enterprise-economics.md#Chains and sale paths`.
- `lat.md/scoring.md`.
