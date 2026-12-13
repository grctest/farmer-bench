# Cut-flowers (`cut_flowers`) entity-readiness audit

- **Entity:** `cut_flowers` — "Annual cut flowers (mixed bedding)" (`src/farmbench/catalog/data/crops/cut_flowers.json`)
- **Prompt:** `prompts/plan-prompt/crops-16-cut-flowers.md`
- **Target:** `prompt_results/entity-readiness/crops/cut-flowers/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not established, likely unviable at field scale** (economic, source-derived arithmetic)
- **Technical support:** The crop exists end to end in current source: catalog row, seed SKU, planting window and slopes, per-cut Celsius GDD, a `flowering` cut gate with four catalog windows, integer bunch lots, florist a/b/c/cull grades, a bunch-denominated cooler with nightly vase-life decay, florist demand settlement, a cull outlet and paid disposal. Remaining gaps: the cut-time cooling gate is serviceability-only with no capacity/physical lot link, rain-on-bloom damage never reaches the grade, no final-planting/prevented-planting date, and a stale `predictedFloweringDay` after each cut.
- **Economic result:** Not established. Source arithmetic shows the florist channel absorbs 120–480 bunches per crop-year while the catalog ceiling is 12,000 bunch/ac and the cooler holds 2,400 bunches; the surplus must clear through the −60% cull outlet or paid disposal against cooler operating and cut-labour costs. This is arithmetic, not a runtime result.
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; recorded as a plan in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Functional | `CROP_IDS` includes it; catalog row, seed SKU, bunch unit, 4-cut plan |
| 2 | Site and soil | Partially functional | soil factors shared; no published flower rotation interval |
| 3 | Nutrition across four cuts | Functional | N/P/K at each cut via `settleCropNutrientsAtHarvest` |
| 4 | Weather, Celsius GDD, flowering gate | Functional (rain gap) | Celsius per-cut GDD; `flowering` required; rain damage hardcoded 0 |
| 5 | Management practices | Partially functional | flower cutter enforced; cutting in rain not gated |
| 6 | Planting calendar | Partially functional | slopes live; no final-planting date/RMA profile |
| 7 | Growth, monitoring, four-cut stand | Functional | cut counter and GDD-to-next-cut published |
| 8 | Harvest timing | Partially functional | windows + stage gate; no stem-quality readout; stale next-bloom day |
| 9 | Harvest execution, bunch units, grading | Functional | integer bunch lot, florist grade, nutrient export per cut |
| 10 | Sale economics by grade | Functional | persisted grade prices every outlet; caller cannot override |
| 11 | Cold chain, decay, decay-to-price | Partially functional | cooler, capacity on hold, nightly decay; no capacity gate at cut |
| 12 | Unsellable and failed output | Functional | cull outlet, disposal cost, refusal gates |
| 13 | Profit, invariants, repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 2 |

1. **CF-01 (High, economic)** — Florist demand cap (120–480 bunches/yr) is orders of magnitude below per-acre bunch output and cooler capacity, so premium revenue cannot cover cooler + cut-labour cost. `src/farmbench/engine/flower-enterprise.ts#FLORIST_DEMAND_MIN_BUNCHES` / `#FLORIST_DEMAND_MAX_BUNCHES` / `#floristDemandCapBunches`; `cut_flowers.json` yield ceiling.
2. **CF-02 (Medium)** — The cut-time cooling gate checks cooler serviceability only; it does not check bunch capacity nor stamp `storageStructureId` on the minted lot, so Night decay prices stamped holding conditions even if the cooler later fails. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
3. **CF-03 (Medium)** — Rain/open-bloom damage is hardcoded to zero in the flower harvest overlay, so wet bloom weather never reaches the florist grade. `src/farmbench/engine/crop-completion.ts` (`rainDamagePct: 0`); `src/farmbench/engine/crop-quality.ts#evaluateFlowerQuality`.
4. **CF-04 (Medium)** — `cut_flowers` has no `FINAL_PLANTING_DAYS` entry and no RMA profile, so final-planting coverage and prevented-planting paths resolve `no_deadline_priced`. `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS`.
5. **CF-05 (Medium)** — After a cut the stand resets GDD but `predictedFloweringDay` is not recomputed, so the published next-bloom date stays the original projection. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.
6. **CF-06 (Low)** — `get_crop_guide` omits `cutting.windows`, `expected_cuts_per_year` and `maturity_stage`; the cut plan is visible only through `get_field_status.flowerCutting`. `src/farmbench/tools/registry/observability.ts`.
7. **CF-07 (Low)** — `ROTATION_INTERVAL_YEARS` has no `cut_flowers` row, so the Sclerotinia host-group pressure falls back to interval 1 silently. `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` / `#rotationPathogenPressure`.

See `findings-and-fixes.md` and `verification.md`.
