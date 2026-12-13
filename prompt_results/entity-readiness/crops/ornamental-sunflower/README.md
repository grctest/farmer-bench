# Ornamental sunflower (`sunflower_flowers`) entity-readiness audit

- **Entity:** `sunflower_flowers` — "Ornamental sunflowers (cut stems)" (`src/farmbench/catalog/data/crops/sunflower_flowers.json`)
- **Prompt:** `prompts/plan-prompt/crops-17-ornamental-sunflower.md`
- **Target:** `prompt_results/entity-readiness/crops/ornamental-sunflower/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not established** (economic)
- **Technical support:** The crop is a distinct id from oilseed `sunflower` with its own catalog row, seed and plug SKUs, bunch unit, per-cut Celsius GDD, bloom-stage cut gate, flower-cutter scope, Sclerotinia host-group sharing, cooler and florist settlement. Gaps: cooler gate at cut is serviceability-only, rain/wind damage never reaches the grade, no final-planting date, the shared Sclerotinia rotation reads only two seasons, and pollination moves bunch yield but not grade.
- **Economic result:** Not established. Same demand-cap arithmetic as cut flowers: the florist channel absorbs 120–480 bunches per crop-year against a 5,400 bunch/ac ceiling and a 2,400-bunch cooler. No fixed-seed run.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded as a plan in `verification.md`.

## No-alias check (the prompt's critical guard)

| Alias risk | Exact file/symbol | Result |
|------------|-------------------|--------|
| Bushel seed conversion | `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` | No `sunflower_flowers` row → no bushel weight |
| Water-stress id collapse onto oilseed | `src/farmbench/engine/yield.ts#waterStressCropIdFor` (line 235) | Returns `sunflower_flowers` itself, with its own `WATER_STRESS_KY` row |
| Grain handling | `src/farmbench/catalog/data/grain-handling.json` | `handling_class: "ornamental"`, no elevator moisture/test weight |
| Market unit | `src/farmbench/engine/markets.ts#MARKET_PRICE_UNITS` | `sunflower_flowers: FLOWER_SALE_UNIT` (bunch); oilseed `sunflower: 'lb'` |
| Rotation host | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` | Shares `sclerotinia` with `sunflower`/`dry_bean` (intended) |

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, distinct from oilseed | Functional | distinct id, seed + plug SKUs, bunch unit |
| 2 | Site and soil | Partially functional | soil factors shared; rotation interval missing for the ornamental |
| 3 | Nutrition | Functional | own ornamental baseline 95/45/75 lb/ac; stem-lb removal |
| 4 | Weather, pollination, bloom gate | Partially functional | bloom gate + pollination yield live; rain/wind not priced |
| 5 | Management practices | Partially functional | flower cutter enforced; hive is a capacity input |
| 6 | Planting calendar | Partially functional | slopes live; no final-planting date |
| 7 | Growth and monitoring | Functional | cut counter published; stale bloom projection after cut |
| 8 | Harvest timing | Partially functional | bloom gate; no stem-length readout |
| 9 | Harvest execution, stem/bunch units | Functional | integer bunch lot, florist grade |
| 10 | Sale economics by grade | Functional | bunch price, persisted grade |
| 11 | Cold chain | Partially functional | cooler + nightly decay; no capacity link at cut |
| 12 | Unsellable and failed output | Functional | cull, disposal, invariants |
| 13 | Profit, invariants, repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 2 |

1. **OS-01 (High, economic)** — Florist demand cap 120–480 bunches/yr against a 5,400 bunch/ac ceiling and 2,400-bunch cooler. `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES`/`#FLORIST_DEMAND_MAX_BUNCHES`/`#floristDemandCapBunches`.
2. **OS-02 (Medium)** — Cooler gate at cut is serviceability-only and the lot is not linked to the cooler. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`.
3. **OS-03 (Medium)** — Rain and wind damage on open blooms are not modelled; `rainDamagePct` is hardcoded 0. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/crop-quality.ts#evaluateFlowerQuality`.
4. **OS-04 (Medium)** — No final-planting date or RMA profile for `sunflower_flowers`. `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS`.
5. **OS-05 (Medium)** — Pollination changes bunch yield only, not grade or stem quality; the shared Sclerotinia rotation interval for the ornamental is missing, so only two seasons are examined. `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`; `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`.
6. **OS-06 (Medium)** — `predictedFloweringDay` is not recomputed after a cut. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.
7. **OS-07 (Low)** — `get_crop_guide` omits the cut plan. `src/farmbench/tools/registry/observability.ts`.
8. **OS-08 (Low)** — `ROTATION_INTERVAL_YEARS` has no `sunflower_flowers` row while oilseed `sunflower` is 2. `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`.

See `findings-and-fixes.md` and `verification.md`.
