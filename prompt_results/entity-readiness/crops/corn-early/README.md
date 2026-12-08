# Corn early hybrid (`corn_early`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/crops-02-corn-early.md`
Output: `prompt_results/entity-readiness/crops/corn-early/`
Evidence base: **source-only**. No runtime probe was authorised or performed (no `bun test`, no full check chain, no live model provider, no dispatcher session). Every verdict below is either **source-verified** from the current tree or explicitly **not probed**. A referenced ruleset/horizon for a future probe is `realism_v1`, 365 days, with a fixed seed recorded by the probe operator.

## Overall verdict

**Partially functional.**

The shared crop engine is wired for `corn_early`: it is a real catalog entity with its own GDD (10/30 C, 1,250 C-days), Apr 10-May 25 planting window, Sep 5-Oct 15 harvest window, 195 bu/ac ceiling, 150 lb/ac N reference and 33,500 seeds/ac rate. It has its own uptake shapes, nutrient baseline and removal row, its own calibrated planting window and late tiers, and its deliberate aliases (Ky group, stress weights, specialty band, grain handling, market crop) resolve where they should. The spot-elevator and `ip_corn` paths can price a graded lot from engine truth, and storage/drying/refusal/invariant paths are live.

It is **not fully functional** as the prompt describes it: three of the four named marketing channels reject the entity, the crusting/replant mechanic is inert without a `corn_early` trigger, the published 0.955 final-stand fraction is not applied, the crop guide cannot see the inherited handling profile or `ip_corn`, the -4% seed discount never reaches cash at the 1-cent seed floor, and GDD still accrues on untrafficable ground contrary to the design docs. No fixed-seed 365-day run exists, so repeatability and profitability are unproven.

## Separate results

**Technical support:** *Partially supported.* Core plant -> grow -> harvest -> store -> sell spot loop is source-wired end to end with persisted state, Night passes and invariants. Entity-specific differentiation is incomplete (F-01, F-02, F-04, F-05, F-07). No runtime success is claimed.

**Economic viability:** *Not established.* No fixed-seed 365-day `corn_early` season was run. Source-derived arithmetic from catalog constants is positive at the ceiling (195 bu/ac x 460c = 89,700c/ac gross; 150 lb N x 55c = 8,250c; seed at the 1c floor = 33,500c; break-even ~37.4 bu/ac on seed+N), but that is an upper-bound calculation using the catalog ceiling and spot reference, not a realized result. `cumulativeQuality`, weather, price movement, fixed machinery cost and interest are unpriced in that arithmetic. The committed whole-farm reference year is not profitable, but it is not a `corn_early` result.

## Enhancement pass

- **Verdict:** Partially functional -> Partially functional (unchanged).
- **Counts:** 19 findings - 18 confirmed, 0 corrected, 1 invalidated (F-11), 1 new (NEW-01, green snap unwired; canonical ID corn CR-F01).
- Every finding was re-derived against current source; no runtime probe was authorised or performed.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional (with discovery gaps) | `CROP_IDS` includes it; catalog GDD/window/ceiling are its own; `corn_early_95rm` resolves -8 days/96%/55%/-4%; crop guide misses the handling profile and `ip_corn` (F-05) |
| 2 | Site and soil | Fully functional (with rotation-memory gap) | Soil class, pH, trafficability, compaction, frost pocket all reach the read/settlement; continuous-corn penalty counts both corn ids; host-group memory does not (F-12) |
| 3 | Nutrition | Fully functional | Own uptake shapes/baseline/removal; 150 lb/ac reference with no automatic credit; harvest export capped by pool |
| 4 | Weather and climate | Partially functional | Corn Ky (1.3 / 0.4 V6-V12 / 1.5 VT-R1 / 0.8 R2-R5), flowering heat, hail, frost, frost-escape projection are live; GDD not trafficability-gated (F-08); disease trait modest |
| 5 | Management practices | Partially functional | Seedbed, depth, downforce, calibration, spray efficacy, bee hazard, no-till refusal live; 0.955 final stand not applied (F-04); 53 L/ha is provenance only (F-19) |
| 6 | Planting calendar | Partially functional | Own calibrated window and 155 void deadline live; the "non-RMA" premise is false (F-03); no replant trigger (F-02) |
| 7 | Growth and monitoring | Fully functional (citation drift) | 1,250-GDD stage ladder and field reads live; `advanceStandDayWithClimate` is test-only (F-09); trafficability GDD gap (F-08) |
| 8 | Harvest timing | Fully functional (window advisory) | Moisture resolves the corn profile; early/late losses priced; harvest window not enforced (F-10) |
| 9 | Harvest execution and grading | Fully functional (notice defect) | `corn_header_8row` scope includes `corn_early`; combine loss, header mismatch, rock damage, integer bushels, nutrient export live; BIN_FULL names `sell_grain` (F-06); 195 is not a hard cap (F-18) |
| 10 | Sale economics by grade | Partially functional | Spot elevator + `ip_corn` settle from engine truth; co-op/direct/CSA/food hub reject (F-01); -4% seed premium ineffective (F-07) |
| 11 | Storage and spoilage | Fully functional (minor profile gap) | Wet clocks, bin prep 0.6/0.45/1.0, silo heating, mixing, mycotoxin, pests, drying all resolve the corn profile; `grainMoistureBandsForCrop` does not alias (F-16) |
| 12 | Unsellable and failed output | Fully functional | Severe-moisture, sample-grade, identity, residue and lien gates; zero-payable disposal at a posted cost; no double sale |
| 13 | Profit, invariants and repeatability | Not verifiable | No fixed-seed 365-day run; invariants, rotation and guard paths are source-verified; economic result not established |

## Top findings

| ID | Severity | Title | Location |
|---|---|---|---|
| F-01 | High | Co-op/direct-CSA/food-hub channels reject `corn_early` while haul ranking offers them | `catalog/data/markets/markets.json:44-51`, `:77-87`, `:151-165`; `tools/registry/market-channels.ts:455-494`; `tools/registry/logistics.ts:480-488` |
| F-02 | Medium | No `corn_early` replant trigger: crusting cannot thin the stand and `get_replant_advice` is unsupported | `engine/timing-curves.ts:522-580`; `engine/crop-zones.ts:1587-1612`; `tools/registry/observability.ts:2696-2750` |
| F-03 | Medium | Prompt's "explicitly non-RMA" claim contradicted by a shipped RMA profile (prior CE-03) | `engine/calibrated-finance.ts:148-160`; `engine/timing-curves.ts:981-990` |
| F-04 | Medium | `typical_final_stand_fraction` 0.955 not applied outside canola | `engine/crop-completion.ts:1003-1010`; `catalog/data/crops/corn_early.json:39` |
| F-05 | Medium | `get_crop_guide` misses the inherited corn handling profile and `ip_corn` | `tools/registry/observability.ts:1730-1735`, `:1771-1777` |

Full list with fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
Method and evidence classes: [verification.md](verification.md).

## Prior-audit items (prompt "Current implementation notes")

- CE-02 inherited full-season corn planting slopes: **still open** - `PLANTING_SLOPES.corn_early` exists but is a separate row with its own optimum (115) and late slope (0.012); the calibrated `corn_early` window is used at settlement (`timing-curves.ts:351-359`, `crop-completion.ts:817-833`). The legacy slopes remain a second table for callers that do not use the calibrated path.
- CE-03 RMA profile vs non-RMA claim: **still open** - see F-03.
- CE-04 -8-day maturity is a catalog GDD delta: **confirmed** - 92 RM days and 1,150 GDD target from the 1,250 catalog base (`varieties.ts:43-52`, `varieties.json:5-14`).
- CE-05 `confidence: low` provenance: **still open** - every `corn_early` provenance block is estimate/low (`catalog/data/crops/corn_early.json:72-102`).
