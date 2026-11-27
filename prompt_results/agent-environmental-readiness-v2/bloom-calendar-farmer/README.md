# Audit index — bloom-calendar farmer

Source-first audit of wildflower/crop bloom windows and mowing blackout (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims source-verified from `src/` against non-test `lat.md/` docs.

**Overall verdict: PARTIALLY READY.** The calibrated bloom calendar is loaded and consulted, placement bonuses reach daily honey gain, and cut-regrowth blackout is real. But the blackout is reachable only through the forage `cut` action on fields with `pastureAcres > 0` — a pure blooming cash crop cannot be mown through the advertised tool surface, and the observed `bloomBonusForField` never exposes the 45-day cut window to the agent.

## Stage documents

1. [Orientation](stage-1-orientation.md) — `get_apiary_quality`, `get_field_status`, bloom windows.
2. [Placement](stage-2-placement.md) — `manage_bees place`, `bloomBonusForField`, `near_bloom_placement_factor`.
3. [Calendar windows](stage-3-calendar-windows.md) — `APIARY_BLOOM_CALENDAR`, `FORAGE_CUT_NECTAR_WINDOW_DAYS`.
4. [Mowing blackout](stage-4-mowing-blackout.md) — cut stamp → nectar dearth.
5. [Honey flow](stage-5-honey-flow.md) — `apiaryBloomActive` → daily gain.
6. [Harvest and grade](stage-6-harvest-and-grade.md) — lot, grade, cash.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 mowing blackout unreachable for pure bloom crops (MEDIUM), F2 cut window not observed (MEDIUM), F3 honey grade independent of bloom (LOW).

## Design intent sources

`lat.md/crops.md#Crop development`, `lat.md/catalog-domains.md`, `lat.md/land-water.md#Crop history and rotation`, `lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, root `README.md`.
