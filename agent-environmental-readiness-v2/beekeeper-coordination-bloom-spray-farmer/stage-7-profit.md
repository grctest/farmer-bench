# Stage 7 — Profit (beekeeper coordination)

**Status: partially working.** Coordination has cash/NAV channels, but no published fixed-seed year shows it paying.

## Design intent

Prompt §3.7 asks whether a fixed-seed 365-day year rewards coordinating with sprayers and punishes careless bloom spraying.

## What works / is consequential

- Coordination changes cash through the pollination fee factor (`bees.ts:1334-1346`): `feeFactor = (1 - feeDockShare) × forageScale`, with the 25% dock removed by a valid notice.
- Poisoning reduces colony health/population (`bees.ts:981-986`), which lowers future honey and `effectiveHives` (`bees.ts:571-585`), and `beeHazardYieldFactor` reduces harvest lot value (`crop-completion.ts:1054-1070`).
- Standing and honey grade carry signed NAV adjustments (`scoring.ts:330-362`).

## What is broken / missing

- `docs/reference/scripted-year-baseline.json` seed 1 profit −470,673 cents, one crop lot; no apiary/coordination `mechanicScenarios` entry or counterfactual.
- Because settlement always assumes an uncoordinated bloom spray (stage 5), the "careless" baseline is artificially penalized even with no spraying, so any published comparison would overstate coordination's value until that bug is fixed.

## How to fix

Fix the unconditional fallout first, then publish paired fixed-seed scenarios (coordinated vs uncoordinated bloom spray beside hives) with NAV/profit and fee-breakdown evidence in the reference baseline.
