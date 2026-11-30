# Stage 3 — Stress

**Verdict: Functional for water stress; the dearth gate is bloom-calendar-based rather than drought-based.**

## Design intent

`lat.md/livestock-systems.md#Species-specific husbandry` covers bee nectar/health husbandry; the lens requires drought-driven nectar dearth to jointly cut honey gain and health.

## What works

- [source-verified] A dehydrated colony halves nectar flow (`water.nectarFactor` multiplies `nectarFlow`, `bees.ts:1108-1118`) and loses 0.5 health per tick (`:1142-1147`); both constants are published (`COLONY_WATER_STRESS_NECTAR_FACTOR`/`HEALTH_PER_TICK`, `:75,77`).
- [source-verified] `forageDearth` is tracked with a grace counter and a separate health debit (`FORAGE_DEARTH_GRACE_TICKS` = 28, `FORAGE_DEARTH_HEALTH_PER_TICK` = 0.25, `apiary-gates.ts:25,28`; applied at `bees.ts:1088-1094,1131-1141`).
- [source-verified] Drought severity does reach `forageIndex` (`bees.ts:1095-1103`) and `apiary-quality.ts#droughtDesiccationFactor` (`:102-104`), so honey quality falls in a drought.

## What is broken or missing for the agent

- [source-verified] `forageDearth` is `inNectarSeason && bloomMultiplier <= FORAGE_DEARTH_FLOOR` (`bees.ts:1088-1091`), driven by the bloom calendar/field bloom, not by `droughtSeverityForState`. A hot dry spell with active bloom therefore does not trigger the dearth health debit (H-03).
- [source-verified] `colonyWaterObservation.waterStressed` is used only by alerts, not by the settlement path; settlement uses `consumeColonyWater` directly (consistent, not a finding).

## How to fix

- Include `droughtSeverityForState(state) > 0` (or a scaled dearth floor) in the `forageDearth` predicate so a drought-driven dearth is observable and health-priced (H-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Stress factors (:76/:78) are live; dearth predicate is bloom-based (Medium). Open lens-level caveats: Medium Dearth predicate is bloom-calendar-based (see findings-and-fixes.md).
