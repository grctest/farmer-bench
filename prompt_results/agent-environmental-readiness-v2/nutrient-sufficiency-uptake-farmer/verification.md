# Verification — nutrient-sufficiency uptake farmer

## Method

Static audit: read the cited `lat.md` sections and source files, checked
symbol definitions and call sites with grep. **No benchmark run was executed**
in this environment (no shell access, and `/tmp/opencode/audit-brief.md` was
absent). Claims are therefore about code wiring, not about a realized seed-1
season.

## Static checks performed

| Check | Result |
|---|---|
| `soil.ts#nutrientSufficiency` has production callers | Yes — `crop-nutrients.ts:264`, `nutrient-demand.ts:738`, `spatial-nutrients-spray-health.ts:377` |
| `soil.ts#phQualityFactor` reaches settlement | Yes — `agronomy.ts:2012` multiplies `nutrientQuality` |
| `nutrient-demand.ts#cumulativeBetaUptake` used in demand interval | Yes — `nutrientDemandForGddInterval` (`nutrient-demand.ts:678`) |
| `crop-nutrients.ts#applyCropNutrientUptake` called by agronomy tick | Yes — `agronomy.ts:1377` |
| `fertilizer.ts#fertilizerNutrientApplication` reaches soil mutation | Yes — `crop-operations.ts:524` then `applyNutrients` at 530 |
| `yield.ts#yieldPotential` has production callers | Yes — `crop-zones.ts:496`, `crop-completion.ts:1037` |
| `soil.ts#nitrateLeachingKgHa` used | Yes — `updateSoilWithFlux` (`soil.ts:605`) |
| Spatial OM mineralization debits organic pool | **No** — `spatial-nutrients-spray-health.ts:365-377` (N-01) |
| Spatial application applies retention | **No** — `spatial-nutrients-spray-health.ts:519` (N-02) |

## Not verified dynamically

- Whether a fixed-seed 365-day year is net-profitable for a sufficiency-driven
  operation (stage 5). Needs a run: plant a nutrient-limited field, compare
  harvested bushels against a well-fertilized control on the same seed.
- The exact magnitude of N-01's N creation over a season. Suggested probe:
  log `activeOrganicNitrogenKgHa` and `nitrogenKgHa` before/after a grid tick;
  the sum should be conserved and is expected to grow.

## Suggested commands for an operator with shell access

```bash
bun run dev -- --seed 1 --days 365      # or the repo's documented runner
# then diff harvested yield of a fertilized vs unfertilized field on seed 1
```

## Prompt's own "remaining caveat" cross-check

The prompt notes "[Medium-High] retention is still dropped at completion and OM
mineralization is credited without a pool debit." This audit confirms the OM
mineralization half on the spatial path (N-01) and finds retention is dropped
only on the spatial path (N-02) — the scalar completion path does apply it.

## Enhancement pass

Re-verified every finding against current `src/farmbench` (no runtime, no
provider, no lat CLI). Evidence classes: all source-verified; nothing
runtime-probed; no committed artifacts were needed.

- **Re-verified:** N-01 (defect moved to `spatial/grid-tick.ts:753-758` ->
  `spatial/kernels.ts:140-143`; the cited `applyCropNutrientUptakeToCell` is
  unreachable), N-02 (`fertilizerZoneApplication` at
  `spatial-nutrients-spray-health.ts:519`, called from `crop-zone-commit.ts:699`
  with no retention), N-03 (`crop-nutrients.ts:261-264`, `soil.ts:807`,
  `yield.ts:102-109`; re-graded Medium -> Low), N-04
  (`spatial-nutrients-spray-health.ts:254-301`, `crop-nutrients.ts:287-294`,
  `observability.ts:2590-2618`), N-05 (`lat.md/nutrient-herd-detail.md:17` vs
  `crop-nutrients.ts:192-322`), N-06 (`yield.ts:16-33`), N-07
  (`observability.ts:2563-2577` vs `phenology.ts:717-740`), N-08
  (`soil.ts:737-744`).
- **New:** NEW-01 - the grid nutrient rasters are written only at allocation
  and seeding (`spatial/layers.ts:113-117,141-163`); uptake returned by
  `nutrientCellTick` is discarded except for quality (`grid-tick.ts:738-765`).
- **Could not be re-verified dynamically:** seasonal magnitude of N-01 /
  NEW-01, and the profitability stage; needs a seeded 365-day run (seed 42,
  current ruleset, "standard diversified farm", 365 days) - runtime not
  re-probed.
- **Queries used:** `grep applyCropNutrientUptakeToCell`, `grep
  applyFertilizerToZones|fertilizerZoneApplication`, `grep layers.nitrogenKgHa`,
  `grep mineralizedN|mineraliz` in `src/farmbench/engine/spatial`, plus targeted
  reads of `spatial/grid-tick.ts`, `spatial/kernels.ts`, `spatial/layers.ts`,
  `crop-nutrients.ts`, `soil.ts`, `nutrient-demand.ts`, `observability.ts`.
- **Summary:** confirmed 5, corrected 3, invalidated 0, new 1.
