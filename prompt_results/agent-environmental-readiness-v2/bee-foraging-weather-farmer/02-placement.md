# Stage 2 - Placement

## What works (source-verified)

- Hive placement is a real action (`manage_bees place`), and siting quality is graded by `assessHiveSiting` plus `geographyForageFactor` (`apiary-quality.ts`), so where hives sit changes forage.
- `bloomBonusForField` adds a nectar multiplier for crops in bloom over the `FORAGE_CUT_NECTAR_WINDOW_DAYS` window, and the colony tick multiplies it into nectar flow (`updateColony` lines 1258-1306).
- Unplanned moves cost health (`hiveMoveStress`), so placement is not free.
- `driftExposureForPlacement` prices spray-drift exposure at a site.

## Gaps for an agent

- Siting is graded but the weather-exposed baseline (wind shadow, frost pocket) is not shown beside it; the agent sees a composite factor (Low).
- The move-plan/briefing requirement (`requireStandPlan` for contracted hives) is enforced, but the stress cost is not quoted before the move (Low).

## Verdict

**Reachable and functional**: siting and bloom set a real nectar baseline.
