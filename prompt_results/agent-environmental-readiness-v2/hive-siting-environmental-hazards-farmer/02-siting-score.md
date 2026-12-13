# Stage 2 - Siting score

Question: are `assessHiveSiting`, `SITING_STOCK_HAZARD` and `SITING_SPRAYER_ROUTE` real, calibrated and visible?

Evidence class: source-verified. Runtime: not re-probed.

## Where the siting score lives

- `assessHiveSiting` itself: `src/farmbench/engine/apiary-quality.ts:750-802`.
- Site vocabulary: `src/farmbench/engine/apiary-quality.ts:655-661` (`HIVE_SITE_CONSTRAINTS`: `yard`, `near_bloom`, `spray_adjacent`, `stock_route`, `water_point`) and the persisted seam vocabulary `src/farmbench/engine/state/foundation-seams.ts:116-124` (`HIVE_SITE_KINDS`).
- Proximity weighting: `src/farmbench/engine/apiary-quality.ts:804-812` (`neighbourProximity`).
- Tool: `src/farmbench/tools/registry/quotes.ts:1164-1196` (`assess_hive_siting`, order 75.9, phase `*`, read-only).
- Consumption: `src/farmbench/engine/bees.ts:1195-1202` (assessment from seam kind), `:1257-1259` (hazard factor), `:1308-1318` (nectar flow), `:1328` (forage weather), `:1355-1369` (health and herd cost), `:1528-1529` (persisted factors), `:1543-1547` (hive value).

## What works

- All three hazard codes are real and distinct: stock (`SITING_STOCK_HAZARD`, `colonyHealthPerDay` 1.5, `herdHealthPerDay` 1, `hazardFactor` 0.25 x proximity), water (`SITING_WATER_HAZARD`, 1.5 / 0.6, 0.2 x proximity), sprayer (`SITING_SPRAYER_ROUTE`, 0.375 / 0, 0.15 x proximity, `driftExposureFactor` = proximity) - `src/farmbench/engine/apiary-quality.ts:756-791`.
- The score is not cosmetic: the hazard factor multiplies nectar flow and forage weather, subtracts health each tick and scales hive `valueCents` (see [06-honey-impact.md](06-honey-impact.md)).
- A unit test pins the stock-route arm end to end at the engine level: `tests/unit/engine/bees-w7-environmental.test.ts:216-231` (hazard factor > 0, honey below yard, `HIVE_STOCK_HAZARD` notice).
- The neighbour distance changes the score (`neighbourProximity`), and the assess tool defaults it from state.

## What is broken or missing

1. **The score is uncalibrated.** The constants 0.25/0.2/0.15, 1.5/1/0.6 and 0.375 have no calibration row or published source; only "hazard factor > 0" is tested. The apiary catalog itself is `provenance: estimate, confidence: low` (`src/farmbench/catalog/data/apiary/apiary.json`). The calibrated bloom-temperature bands in the same file have explicit bands, the siting numbers do not (HS-08).
2. **`allowed` is always true.** Every branch returns `allowed: true` (`src/farmbench/engine/apiary-quality.ts:756-801`), and no placement path refuses a hazardous site - the hazard is a bounded debuff, never a block (HS-06). `requireStandPlan` only enforces a stand plan for paid pollination, explicitly "stock-route siting is flagged, not blocked" (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:119-124`).
3. **The codes are visible only through the quote tool.** They are not persisted, not in the observation, and not in `get_apiary_quality` (HS-09).
4. **`assess_hive_siting` reads `siteKind` but the shared vocabulary advertises `site`** (`src/farmbench/tools/registry/quotes.ts:1176`; `COMMON_TOOL_ARG_KEYS` contains `'site'`). Unknown site kinds fall through to `SITING_OK` with no validation (HS-03).
5. **Neighbour default mismatch** between the tool (5 km) and the tick (0 km -> maximum hazard) (HS-07).
6. **The hazard is applied every tick for the seam's lifetime** with no season or livestock-presence gate, and the herd debit is applied to every herd, not the herd on the route (`src/farmbench/engine/bees.ts:1355-1369,1950-1966`) (HS-06).

## Fixes

- Add a calibration table for the three site kinds (hazard factor and per-day health costs) next to the forage bands in `apiary-quality.ts`, with a test pinning the ordering stock >= water > sprayer and the monotonicity in neighbour distance.
- Either add a hard refusal above a lethal threshold (e.g. `allowed: false` when `hazardFactor >= 0.25` and a sensitive neighbour is within 0.5 km) or rename `allowed` to `advisory` so the result cannot be read as a gate.
- Gate `colonyHealthPerDay` on season/occupancy and the `herdHealthPerDay` debit on herds whose paddock is the route (`PaddockState` in `src/farmbench/engine/housing.ts:105-130`).
- Fix the `site`/`siteKind` alias and validate the enum (see [01-orientation.md](01-orientation.md)).
