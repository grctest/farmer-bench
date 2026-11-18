# 02 — Orchard, vineyard and perennial crop husbandry

FarmBench can grow and harvest annual row crops in impressive detail, but it cannot run a fruit orchard, vineyard, or managed perennial stand as an *agent-managed enterprise*. This is one of the largest crop-care gaps.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/perennial-blocks.ts` adds four code-level orchard profiles, a priced field-level block seam, windowed annual pruning and thinning, bounded yield history with biennial-bearing effects, a crop-quality factor that is exactly 1 without a block, and overdue care alerts. Tools: `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `get_perennial_status`. See `lat.md/crops.md#Orchard and perennial husbandry` and `tests/unit/engine/perennial-blocks.test.ts`.

Deliberately deferred: catalog crop ids and dedicated work orders (orchard ids are block-level and avoid catalog-validated planting paths), per-zone fruit quality, frost-pocket microclimate and stand replacement decisions.

## What exists today

- Annual crop lifecycle: GDD phenology, stage gates, yield factors, harvest grading and moisture — `lat.md/crops.md#Crop development`, `lat.md/crops.md#Yield and harvest`.
- Perennial value and aging: `perennialStandValueCents`, `alfalfaStandAgeFactor`, `advanceStoredCropQuality` — `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crop-operations.md#Quality grading`.
- Protected cultivation and transplants: `buildProtectedStructure`, `raiseTransplants`, `plant_transplants` — `lat.md/crops.md#Tillage strategy and field plans`, `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`.
- Specialty quality grading (malting barley, potatoes, sugar beets, alfalfa) — `lat.md/crops.md#Crop quality and rotation memory`.

These cover the *valuation* of perennial stands but not the *management* of them. There is no fruit-tree or vine crop in the supported crop union (`lat.md/catalog-domains.md#Schema and validation` pins `CROP_IDS`), no dormant-season pruning, no canopy/thinning decisions, no trellis or training system, and no multi-year perennial lifecycle (establishment → juvenile → bearing → renewal/removal) that the agent can steer.

## The gap

A real orchard/vineyard farmer repeatedly makes decisions that FarmBench never asks an agent to make:

- **Dormant and summer pruning** — choosing which canes/spurs to keep, balancing vegetative vs. fruiting wood, timing cuts to avoid disease and frost.
- **Training/trellising** — choosing and maintaining a training system (e.g. vertical shoot positioning, pergola, open centre) and replacing broken posts/wires.
- **Crop load management** — blossom or fruit thinning, girdling, and "on/off" year (biennial bearing) mitigation; this is a genuine annual yield/quality trade-off.
- **Fruit-specific quality** — sunburn, frost ring, hail scab, sugar/acid ratio, size distribution, colour, and maturity-stage harvest windows rather than grain moisture.
- **Perennial stand lifecycle** — establishment years with no yield, gradual yield ramp, senescence, replant decisions, and the large capital commitment of removing and re-establishing a block.
- **Site and microclimate** — frost pockets, slope/aspect, chill-hour accumulation, and how protected structures or wind machines alter frost risk.
- **Irrigation and fertility timing specific to fruit** — post-harvest vs. bloom nutrient windows, deficit irrigation strategies.

Because the benchmark's crop list and phenology are annual/row-crop shaped, none of this can currently be expressed even as a work order.

## Why it matters for an AI agent

Orchard management is a *long-horizon, delayed-feedback* planning problem: a pruning or thinning decision this spring affects yield and quality one to three seasons later. That is exactly the kind of inter-year reasoning a long-horizon benchmark should measure, and it is currently absent. It also creates a distinct delegation problem — pruning crews need certified/skilled labour and close supervision, unlike a combine pass.

## Implementation sketch

1. **Catalog (`lat.md/catalog-loaders.md#Calendar, crops, varieties`)**: extend `CROP_IDS` with orchard/vine crops (apple, grape, peach, cherry) and add a `perennialProfiles` table: chill hours, bloom window, fruiting-age ramp, biennial-bearing tendency, target crop load, thinning window, harvest maturity bands, and stand lifetime.
2. **State seam (`lat.md/state-seams.md`, `lat.md/state-model.md#Core and extensions`)**: add an optional `perennialBlocks` seam keyed by field/zone, holding block age, training system, spur/cane counts, crop load, last-prune day, and a bounded history of yield and quality.
3. **Phenology extension (`lat.md/crops.md#Crop development`)**: add a perennial development path driven by chill portions (`chillingHoursSincePlanting` is the existing seed — `lat.md/crops.md#Crop development`) and GDD to bloom/harvest, with on/off-year state carried across years.
4. **Work orders (`lat.md/scheduler.md#Work orders`)**: new `WORK_ORDER_OPERATIONS` entries — `prune`, `thin_fruit`, `train_trellis`, `replace_post`, `apply_dormant_spray`, `harvest_fruit` — each with duration, skill gate and daylight/weather gating through `lat.md/engine-support.md#Timing and task assignment` and `lat.md/compliance-trade.md#Application label checks`.
5. **Quality and yield (`lat.md/crop-operations.md#Quality grading`, `lat.md/crops.md#Yield and harvest`)**: add a fruit-quality model (size/colour/sugar/acid/sunburn/frost) feeding `growingCropValueCents` and harvest lot valuation, replacing grain-moisture dockage for these crops.
6. **Frost and microclimate (`lat.md/weather.md#Field weather`)**: extend `frostKillFactor` and protected-cultivation frost buffering with orchard-specific wind-machine and site-aspect modifiers.
7. **Tools (`lat.md/tool-catalog.md#Field and animals`)**: add `manage_perennial_block`, `plan_pruning`, `set_crop_load_target`, `get_block_status`; expose through `fieldWorkToolEntries` and surface block alerts in `buildObservation` (`lat.md/tools.md#Observations`).
8. **Scoring (`lat.md/scoring.md#NAV and outcomes`)**: re-established blocks carry capital and a multi-year payback; `computeDetailedNav` should value bearing vs. juvenile blocks distinctly. Add an `enterprise mix` line so replacing grain with orchard is a real strategic choice.
9. **Validity (`lat.md/validity.md#Calibration and performance`)**: new calibration bands for perennial yield ramp, thinning response, and fruit-quality price premiums.

## Accelerators

- `lat.md/crops.md#Tillage strategy and field plans` already shows how to add an agent-authored plan plus tools without changing core field physics — copy that additive pattern for `record_pruning_plan`.
- `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` is the model for capital structures that also count toward NAV.
- `lat.md/nutrient-herd-detail.md#Uptake shapes` shows how stage-shaped curves are introduced without touching standard-rule hashes.
- `lat.md/scheduler.md#Coverage and zones` / `lat.md/spatial-realism.md#Field zones` give a ready-made way to prune or thin per-zone and compose results into whole-block effects.

## Acceptance signals

- An agent can establish a block, survive juvenile years, prune/thin on a schedule, and harvest marketable fruit over a multi-year run.
- Standard-rule hashes are unchanged when no perennial blocks exist.
- A no-thinning strategy produces a measurable biennial-bearing and quality penalty; a well-timed thin improves both — i.e. the gap produces a learnable decision, not a cosmetic one.
