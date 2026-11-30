# Stage 5 — Wind-chill danger

**Verdict: Danger is live; shelter factors are duplicated literals.**

## Design intent

`lat.md/nutrient-herd-detail.md#Body condition and hazards` expects dangerous wind-chill thresholds to surface before losses; `COLD_DANGER_WINDCHILL_C = -12`.

## What works

- [source-verified] `coldStressIndex` and `stressIsDangerous` (`livestock-depth.ts`) compute wind-chill; `livestock-tick.ts:203-220` raises thermal health penalty and mortality proportional to `(tMinC - windChillC)` with shelter reduction.

## What is broken or missing for the agent

- [source-verified] Wind-cut factors (barn 0.1 / shelter 0.35 / windbreak 0.6) are hard-coded in `livestock-tick.ts:205-216`, duplicating `shelterThermalRelief(...).coldFactor` (`livestock-ration.ts:963-1004`) (M5). They agree today but are two authorities.

## How to fix

- Call `shelterThermalRelief(herd.shelterKind).coldFactor` in `thermalReserveForHerd` instead of the inline switch.

## Renewal (current source)

Stage is functionally live: `coldStressIndex`/`stressIsDangerous` (`livestock-depth.ts`) and the tick's thermal penalty/mortality (`livestock-tick.ts:203-220`) settle wind-chill danger. The shelter cold-cut factors remain inline literals duplicating `shelterThermalRelief` (F4).
