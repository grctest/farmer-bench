# Bloom-calendar farmer — agentic-readiness audit (v2, original re-analysis)

**Verdict: Partially ready.** Core gap: the bloom calendar, nectar windows and mow blackout are live and reach honey/cash, but the wildflower calendar gates only field-linked hives and no fixed-seed apiary year demonstrates profit (reference seed 1 −470,673 cents).

**Lens.** Wildflower nectar windows and crop bloom state drive honey flow; mowing a bloom crop blackouts nectar. Persona: honey-only apiary, fixed seed 1, public tool surface, no live model provider.

## What works (verified in current source)

- `APIARY_BLOOM_CALENDAR` (`src/farmbench/engine/calibrated-livestock.ts:251-280`) is consumed by `apiaryBloomActive(day)` (`src/farmbench/engine/bees.ts:466-475`) in both the daily tick (`bees.ts:936,1131`) and observations (`src/farmbench/engine/observe-views.ts:1463`).
- Catalog nectar fields are live: `nectar_season_start_day=60`, `end_day=240`, `daily_nectar_flow_kg=0.08` (`src/farmbench/catalog/data/apiary/apiary.json:14-16`) are read in `createApiarySystem` (`bees.ts:712-716, 735-737, 956`).
- `bloomBonusForField` (`apiary-quality.ts:700-744`) is called on a seam-linked field with live crop id, phenological stage and cut ordinal (`bees.ts:915-937`). `BLOOM_CROPS` (`:674-681`) and `FORAGE_CUT_NECTAR_WINDOW_DAYS=45` (`:692`) are live constants.
- Mowing writes the cut stamp (`src/farmbench/tools/registry/field-work.ts:1102-1103`; `src/farmbench/engine/forage.ts:247-248`), which `bloomBonusForField` converts into a 0.7 nectar multiplier and `blooming:false` → `forageIndex` dearth floor 0.3.
- Harvest mints a graded lot with settled `valueCents` (`registry-apiary-harvest.ts:214-234, 317-329`), and sale applies the grade multiplier to cash (`registry-livestock-sales.ts:316-346`).

## What is broken or missing

1. **High** — No fixed-seed profitable bloom-aligned apiary season; seed 1 reference still loses ~$4.7k and has no apiary driver (`docs/reference/scripted-year-baseline.json`).
2. **Medium-High** — The wildflower calendar gap factor applies only when a field seam exists (`bees.ts:913-938`); seam-less hives use `inNectarSeason` and ignore the calendar.
3. **Medium** — No direct "bloom calendar / nectar window" read tool; `get_field_status` (cited in alerts and lifecycle drivers) is not registered — the live tool is `get_fields`.
4. **Medium** — Mow blackout is coupled to the forage-cut stamp only, not to any field operation that terminates a flowering stand.
5. **Low** — `bloomBonusForField` treats `grain_fill` as blooming (`apiary-quality.ts:726-728`), broader than the documented anthesis window.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Placement](stage-2-placement.md)
- [Stage 3 — Calendar windows](stage-3-calendar-windows.md)
- [Stage 4 — Mowing blackout](stage-4-mowing-blackout.md)
- [Stage 5 — Honey flow](stage-5-honey-flow.md)
- [Stage 6 — Harvest and grade](stage-6-harvest-and-grade.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/crops.md#Crop development`, `lat.md/catalog-domains.md`, `lat.md/land-water.md#Crop history and rotation`; `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`, `bees.ts#apiaryBloomActive`, `apiary-quality.ts#bloomBonusForField/#BLOOM_CROPS/#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `catalog/data/apiary/apiary.json`, `observe.ts#buildObservation`.

## Method / constraints

Design docs read first; each stage checked for exposure, reachability and functional settlement against current source. No source code or `lat.md/` modified; no live model provider invoked.
