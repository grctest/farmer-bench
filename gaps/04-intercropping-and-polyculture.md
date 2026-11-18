# 04 — Intercropping, polyculture and cover-crop grazing

FarmBench's crop model is effectively **one crop stand per field/zone per season**. Real farms frequently run mixed systems — intercropping, companion planting, relay cropping, and grazing of cover crops — that create different yield, weed, fertility, and labour trade-offs. This gap limits the benchmark's ability to test diversified cropping decisions.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/intercropping.ts` adds three companion profiles, a priced field-level companion seam, paid grazing that moves forage into herd feed and manure, rest-window enforcement, a termination nitrogen credit, and a neutral-when-absent crop-quality factor. Tools: `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status`. See `lat.md/crops.md#Intercropping and polyculture` and `tests/unit/engine/intercropping.test.ts`.

Deliberately deferred: multi-stand (`stands: CropStand[]`) generalisation of `cropStand`, relay planting, living mulches, and per-stand harvest lots. The v1 models the companion as a field-level seam so catalog-validated planting paths remain untouched.

## What exists today

- One `CropStand` per field/zone with GDD-driven stages and stress-limited yield — `lat.md/crops.md#Crop development`, `lat.md/state-seams.md#Field and records`.
- Rotation history and diversity scoring — `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/land-water.md#Crop history and rotation` (`rotationDiversityIndex`).
- Cover crops appear only as a tillage-policy input: terminated through biomass N and residue return — `lat.md/crops.md#Tillage strategy and field plans`.
- Zone-level fan-out can split a *mixed field* into per-zone outcomes — `lat.md/engine-support.md#Zones and spatial readers` (`planPlantFanout`, `planHarvestFanout`, `mixedFieldNotice`). This is the closest existing mechanism, but it still assumes one crop per zone.
- Integrated livestock exists only at the whole-farm level: grazing leases and paddock rest — `lat.md/land-water.md#Leases`, `lat.md/livestock-systems.md#Housing and grazing`.

There is no representation of two living crops sharing a field, of a cover crop being grazed, or of relay cropping where a second crop is planted into a standing first crop.

## The gap

Farmers use mixed systems for concrete reasons the benchmark cannot currently express:

- **Intercropping / companion planting** — e.g. corn–soybean strips, cereals with legumes, cabbage with insectary plants; changes in light competition, nitrogen fixation, weed suppression and harvest complexity.
- **Relay cropping** — planting a second crop before the first is harvested, with overlapping GDD and moisture demand.
- **Cover-crop grazing** — turning a cover crop into feed, with stocking-density, residual and animal-performance consequences that link `lat.md/livestock-systems.md#Housing and grazing` to `lat.md/crops.md#Tillage strategy and field plans`.
- **Living mulches and underseeding** — perennial forage established under an annual crop; affects soil moisture, erosion and next-year nitrogen.
- **Enterprise diversity scoring** — `rotationDiversityIndex` measures temporal diversity, not spatial or species diversity within a season.
- **Harvest/logistics complexity** — two crops in one field require separate headers, timing, and storage lots; `lat.md/crop-operations.md#Harvest losses and field history` currently assumes a single crop.

## Why it matters for an AI agent

Polyculture is a *resource-allocation and sequencing* problem with delayed interactions: the agent must decide species mixtures, planting dates, termination/grazing timing, and accept more complex harvest logistics in exchange for risk reduction and soil benefits. It tests whether an agent can reason about interacting biological systems rather than a single optimization per field — a meaningful step up in difficulty for a long-horizon benchmark.

## Implementation sketch

1. **State (`lat.md/state-seams.md#Field and records`, `lat.md/state-model.md#Core and extensions`)**: generalise a field's `cropStand` to a bounded list of stands (`stands: CropStand[]`, cap e.g. 2–3) plus a `standInteractions` record for competition/shading factors. Keep the single-stand shape as the default so standard-rule hashes are unchanged.
2. **Catalog (`lat.md/catalog-loaders.md#Calendar, crops, varieties`)**: add `intercropProfiles` with compatibility pairs, competition coefficients, nitrogen-credit sharing, and combined-harvest penalties.
3. **Agronomy (`lat.md/crops.md#Crop development`, `lat.md/engine-support.md#Zones and spatial readers`)**: extend `createAgronomySystem` to iterate stands and apply pairwise light/water/nutrient competition; `planPlantFanout` becomes multi-crop aware while `mixedFieldNotice` reports skipped or incompatible zones.
4. **Grazing bridge (`lat.md/livestock-systems.md#Housing and grazing`)**: add a `graze_cover_crop` operation that consumes standing biomass into `pastureGrowthKgHa` feed, respecting `checkRotation`, `PADDOCK_REST_DAYS_REQUIRED` and `RESIDUAL_MIN_CM`, and returns manure nutrients via `manureHandlingEconomics`.
5. **Work orders (`lat.md/scheduler.md#Work orders`)**: new operations `plant_intercrop`, `relay_plant`, `terminate_cover`, `graze_cover`; each goes through the normal capacity/fuel/wear path (`lat.md/scheduler.md#Capacity`).
6. **Harvest (`lat.md/crop-operations.md#Harvest losses and field history`)**: per-stand harvest lots, header-mismatch and rock losses applied per stand, and separate storage lots.
7. **Scoring (`lat.md/scoring.md#NAV and outcomes`)**: add a diversity/resilience modifier to `computeDetailedNav` or a stewardship measure in `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`, so the agent is rewarded for risk reduction, not just raw yield.
8. **Tools (`lat.md/tool-catalog.md#Field and animals`)**: `plant_intercrop`, `graze_cover_crop`, `get_field_stands`; observations must show all stands, not only the first.

## Accelerators

- `lat.md/engine-support.md#Zones and spatial readers` already solves the "split one field into multiple outcomes and compose them" problem — reuse `zoneFactor` composition (`lat.md/scheduler.md#Coverage encoding and zone commits`) for multi-stand composition.
- `lat.md/nutrient-herd-detail.md#Uptake shapes` provides stage-shaped uptake curves that can be applied per stand without changing existing crop math.
- `lat.md/crops.md#Tillage strategy and field plans` already handles cover-crop biomass N and residue, giving a ready termination path.
- `lat.md/community-welfare.md#Housing and pasture` and `lat.md/livestock-systems.md#Housing and grazing` give the full grazing/stocking rule set to reuse.

## Acceptance signals

- An agent can plant and harvest two crops in one field, with each lot graded and sold separately.
- Grazing a cover crop measurably reduces feed purchases while affecting subsequent soil nitrogen and compaction.
- Single-stand runs remain bit-identical; the new state is optional and canonically omitted when unused.
