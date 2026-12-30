# 02 — Planting for thermal time

## Scope

Are planting work orders settled into stands whose development accumulates GDD from the correct sowing date?

## What works

- `plant_field` creates a real `plant` work order; on settlement (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, ~line 1118) it builds the stand with `createCropStand({ baseTempC: crop.gdd.base_c, upperTempC: crop.gdd.upper_c, gddTarget, plantingDay: completedClock.day, plantingYear: completedClock.yearIndex, ... })`. The stand therefore carries the catalog base/upper temperatures and the actual completion date, not the order-creation date.
- Zoned planting takes the same path (`src/farmbench/engine/crop-zones.ts` ~570): `plantingDay: input.day`, `plantingYear: input.yearIndex`, catalog `baseTempC`/`upperTempC`.
- `gddAccrued` starts at 0 on the stand (`phenology.ts#createCropStand`) and the field's `gddAccrued` is advanced on every tick from that point.
- The ambient cold-seedbed gate is real: a March 2 `plant_field` of `corn_early` was rejected with `COLD_SEEDBED_ZERO_YIELD` (`soilTempC 5.82 < minGerminationTempC 10`). On the Sep 1 winter-wheat date the seedbed gate is satisfied.
- `get_crop_guide` publishes `windowRunDays` (winter wheat planting 178–219, optimal 185–204) so the agent can compute the sowing date without date arithmetic.

## What is broken or missing for an agent

1. **Winter wheat cannot mature from any legal sowing date in the 365-day year.** The optimum sowing day is 185 (Sep 1); the last legal day is 219 (Oct 5). The engine's thermal time from day 185 to day 365 (base 0, upper 25) is ≈ 1,404 GDD even if the chilling requirement were already satisfied (deterministic evaluation of `quarterlyCropGdd`), below the maturity threshold of 1,568 (`STAGE_GDD_FRACTIONS.mature = 0.95 × 1650`) and the 1650 target. With vernalization gating, less accrues. So no legal winter-wheat sowing can reach `mature` in-year (see [07-profit.md](07-profit.md)).
2. **Sowing on the optimal day is blocked by seeded operational gates.** In the probe, after reaching day 185 (Sep 1) the planter attachment was still `laidUp` (from the year-0 winter lay-up, `layUpYearIndex: 0`), so `configure_machine` returned `MACHINE_LAID_UP` (enabling tool `unlay_machine`). Each `unlay_machine` also charges `MACHINE_LAY_UP_COST_CENTS` (8,500) and rejects with `INSUFFICIENT_FUNDS` when cash is exhausted. Separately, the day-185 `plant_field` was refused by the `LIGHTNING_WINDOW` work window, day 186 by `SMOKE_RESTRICTED`, and a third identical retry locked the phase (`LIMIT_REACHED`, "third identical failing call locked for this phase"). An agent must plan around the work windows and the lay-up cost on the one optimal date.
3. **Seeding cash is a constraint before the thermal engine is exercised.** The catalog rate is 1,350,000 seeds/ac; one 20-acre zone needs 27,000,000 seeds, quoted at ≈ 12.15M–16.2M cents (`order_input` of 15M seeds → 12,150,000c; 20M seeds → 16,200,000c). Opening cash is 10,000,000c and the operating line caps at 5,000,000c, so a full-rate 20-acre winter-wheat planting is unaffordable; the live probe planted 10,179,948 seeds (≈38 % of target, population-penalised) and spent 9,161,953c.
4. **Zone scoping is required to plant a partial field.** The whole-field path requires the full 40-acre acreage (and 54M seeds); the open field only has two 20-acre zones, so the realistic entry is `plant_field { zoneIds: [...] }` with zone-specific `seed_units`, which the tool supports but the prompt-facing field status does not advertise as the default path.

## Evidence

- Runtime probe (seed 1): planting window reached day 185 (`calendarDateFromRunDay(185) = {month:9,day:1}`), `get_observation` day 185 `dayLengthHours 14.99`, `solarMjToday 20.9`.
- `plant_field` outcomes observed: `LIGHTNING_WINDOW` (day 185), `SMOKE_RESTRICTED` (day 186), `LIMIT_REACHED` (third identical call), `QUEUED` (`queuedReason: MACHINE_LAID_UP`), and a successful day-188 `OK` (`WO-001` active, 20 acres, `Z-01`) after `unlay_machine` and the work-window retries; ambient `COLD_SEEDBED_ZERO_YIELD` for March corn.
- Runtime probe (seed 1, final run): after `unlay_machine` on all 10 laid-up machines and `configure_machine` OK, `plant_field` was accepted on day 188 (Sep 4); the stand appeared on day 189 (`planted`, 0 GDD, 4 chill hours) and was in `emergence` (58.42 GDD, 126 chill hours) on day 223.
- Source: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, `src/farmbench/engine/crop-zones.ts` (zone stand creation), `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/agronomy.ts` (`quarterlyCropGdd` call site), `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry-work-order-activation.ts`.
- Docs: `lat.md/crops.md` (Crop development; Planting timing and weather losses), `lat.md/season-workflows.md` (Attempt execution).

## Fix

- Give the light-paced enterprise a sowing date that can mature in-year, or extend the scored horizon for winter wheat (the harvest gate already points at `season --days 730`), see [findings-and-fixes.md](findings-and-fixes.md) F-01.
- Reduce the winter-wheat seed price/rate or raise the opening operating line so one light-paced zone is affordable before the first frost (see F-07).
- Make the lay-up round-trip cheaper for a fall-sown crop (e.g. do not lay up the planter until after the winter-wheat window), or surface the `unlay_machine` + work-window gates in the same field-status alert so the optimal sowing day is not silently missed.
