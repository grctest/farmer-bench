# Consequence audit — annual cut flowers (`cut_flowers`)

Scope: the catalog crop `cut_flowers` (a `FLOWER_CROP_IDS` member with `stand_life_years: 1`, 45,000 seeds/ac, 650 °C·d per cut, planting window April 1 – May 20, four June–September cut windows, `light` pollination, 130 lb N/ac reference, 12,000 bunch/ac ceiling, 650 ¢/bunch spot reference), the repeat-cut stand and its `FlowerCuttingState`, bunch lots graded `florist_a`/`florist_b`/`florist_c`/`cull`, the `flower_cooler` (3.5 °C / 92.5 % RH), and the florist demand outlet. Ornamental `sunflower_flowers` and oilseed `sunflower` are out of scope.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Opening scenario | Standard opening: one 40-acre field `F-001` carrying two opening strip zones, $100,000 cash, no flower cooler, no flower inventory |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and stand carry-over claims |
| Realism variant | `realism_v1` where zone/weather seams matter |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, full checks, probes or providers were run. No probe was authorized. |

Evidence classes used below: **source-verified** (read directly in `src/farmbench/**`), **committed-artifact** (catalog JSON, `lat.md/**`, `README.md`, `CHANGELOG.md`), **runtime-probed** (none in this audit), **historical** (prior `prompt_results/` reports, used only as leads).

## Overall verdict

**Partially functional.**

The flower contract itself is real and wired: the closed two-crop identity, bunch units, four catalog cut windows, per-cut GDD, persisted cut counters, state-derived A/B/C/cull grading, nightly vase-life decay, cooler rejection codes, a seeded florist demand cap, paid cull disposal at every non-premium outlet, and a day-365/730 cut-cycle replay assertion all have live callers. But the **default zoned field path bypasses most of the consequence machinery**: zone stands are advanced without any water, nutrient, pest, physical, management or pollination quality input, zoned cuts skip the cooler and crew/PPE gates that the whole-field path enforces, and one florist settlement leaves a cull lot at its full pre-sale value, double-counting NAV. The audit therefore cannot certify the full neglect → delayed degradation → spread → recovery → refusal → NAV chain for this crop.

### Technical support

**Partially functional.** Solid: cut-window and fifth-cut rejection, per-cut GDD/stand reset, harvest grade derivation, cold-holding decay to forced cull, cooler `COOLING_REQUIRED`/`COOLER_FULL` codes, one florist settlement per crop/year/day, cull exclusion from the premium demand path, paid disposal at donation/processing/forced sale, and the rollover replay pin. Defective: zoned agronomy quality is neutral (zone water/N/pest/rotation/pollination never reach the stand), whole-field lots are stamped as cold-held without being in the cooler, zoned cuts have no cooler or crew/PPE gate, pollination never reaches grade, and a partially settled lot keeps its full value while being relabelled cull.

### Economic result

**Partially credible, not verified.** The catalog magnitudes imply a large gross margin (12,000 bunch/ac × 650 ¢ = $78,000/ac reference gross versus $3,600/ac seed at 45,000 seeds × 8 ¢, $480/ac per cut hand labour, a $4,000 cooler plus roughly $11/day operating cost), so the enterprise is not obviously uneconomic. But realised revenue is path-dependent in ways that are not intentional: whole-field lots carry a `flowerCutHoursValueFactor` of 0.5–1 that zoned lots do not, the 18 % florist channel premium is structurally swallowed by the lot-book-value cap, the annual `settle_florist_demand` cap (120–480 bunches) is tiny against thousands of bunches on hand, and a partial settlement both destroys the remainder as cull and leaves its value on the books. No seed-1 budget was executed; these are source-derived bounds, not a measured profit.

## Coverage notes

- Per-entity verdicts (crop, stand, bunch lot, florist outlet) are recorded across gates 1–10; every sub-entity is addressed for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.
- The whole-field flower path (`applyFlowerHarvestCompletion`) is live only on fields without zones; every opening field carries zones (`buildOpeningStripZonesForField`), so the zoned path (`applyZoneDECommit`) is the default and the whole-field path is the seam for zone-less fields. Both are audited.
- Runtime behaviour (actual seed-1 bunches, grades, NAV, demand draws) is not re-probed; every numeric claim below is a formula bound or a catalog value with its evidence class.

## Evidence-base caveats

- Read in full: `README.md`, `CHANGELOG.md`, `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`.
- The remaining top-level `lat.md/**` documents were consulted through targeted searches for flower, cooler, zone, settlement and scheduler references rather than read line by line; that is a coverage limitation of this run, and no status claim rests on an unread document.
- Prior reports in this folder were read after the source trace and are labelled **historical**; they establish nothing current.
