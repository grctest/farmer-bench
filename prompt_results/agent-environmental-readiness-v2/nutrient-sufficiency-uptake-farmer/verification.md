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
