# 05 — Soil amendments and biological inputs

FarmBench has a solid mineral-fertilizer and manure model, but it largely ignores the **biological and organic soil-input toolbox** that many modern farms rely on: compost, biochar, microbial inoculants, and seed treatments. This is a crop-care gap that also weakens the benchmark's ability to model soil-health trajectories.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/soil-amendments.ts` adds four paid amendment profiles, a bounded field seam, expiry, uptake/water-holding factors and a slow-release nitrogen credit; the uptake factor feeds crop quality in `agronomy.ts`. Tools are `apply_soil_amendment` and `get_amendment_status`. See `lat.md/crops.md#Soil amendments and biologicals` and `tests/unit/engine/soil-amendments.test.ts`.

Not yet implemented: catalog-backed profiles, seed-treatment effects on establishment/operator exposure, and direct mutation of soil nutrient pools from the amendment's N credit.

## What exists today

- Mineral nutrients: `fertilizerNutrientApplication`, `applyNutrients`, `applyLime`, legume N credits, beta-shaped uptake, MRTN guidance — `lat.md/crops.md#Nutrients and fertilizer`, `lat.md/nutrient-herd-detail.md#Recommendations`, `lat.md/nutrient-herd-detail.md#Uptake shapes`.
- Manure nutrients, setback and winter-ban rules, incorporation timing — `lat.md/environmental-systems.md#Manure application`.
- Digestate returning nutrients through the soil path — `lat.md/enterprise-economics.md#Diversified enterprises`.
- Soil physics and carbon-relevant metrics: compaction, erosion, runoff, rotation memory — `lat.md/crops.md#Soil`.
- Seed ordering with refuge checks — `lat.md/machinery-labor.md#Inputs and upkeep` (`seedOrderRefugeCheck`).

Missing: compost/biochar as distinct soil amendments with carbon and water-holding effects; microbial inoculants (mycorrhizae, rhizobia, biostimulants); and seed-applied treatments (fungicide/insecticide/inoculant) as a decision with cost, handling safety, and efficacy.

## The gap

Soil amendments and biologicals behave differently from soluble fertilizer:

- ** compost** adds nutrients slowly, improves aggregate stability and water-holding capacity, and has variable analysis and maturity; it also has a distinct cost and spreading logistics.
- **Biochar** is primarily a long-lived carbon and water/nutrient-buffering amendment, with a large upfront cost and multi-year payback.
- **Microbial inoculants** (mycorrhizal fungi, rhizobial bacteria, biostimulants) change nutrient uptake efficiency and stress tolerance, but efficacy depends on soil conditions, crop, and timing — a genuinely uncertain, information-sensitive decision.
- **Seed treatments** change establishment, early pest/disease risk, and operator exposure, and interact with refuge/compliance rules already in `lat.md/compliance-trade.md#Specialty contracts and identity preservation`.
- **Soil-health trajectory** — repeated organic amendments change soil organic matter, compaction and erosion risk over years, which the current model only partially prices (`lat.md/crops.md#Soil`).

## Why it matters for an AI agent

These inputs create an *uncertain, information-dependent ROI* decision: expensive, slow-acting amendments vs. cheap soluble fertilizer, with effects that depend on soil tests, weather, and multi-year horizon. That is a strong agentic test — it rewards scouting/soil testing (`lat.md/precision-agronomy.md#Soil testing`), long-horizon planning, and risk attitude, none of which the current binary fertilizer decision demands.

## Implementation sketch

1. **Catalog (`lat.md/catalog-domains.md#Products, markets, and finance`)**: extend the product catalog with amendment profiles — guaranteed analysis, carbon fraction, maturity/quality band, nutrient release curve, water-holding effect, cost per ton, and application logistics.
2. **State (`lat.md/state-seams.md#Field and records`, `lat.md/soil.ts` seam via `lat.md/crops.md#Soil`)**: track per-field `amendmentState` — cumulative organic carbon, last compost/biochar application, active inoculant with expiry, and treated-seed lot markers.
3. **Soil physics (`lat.md/crops.md#Soil`)**: add `soilOrganicCarbon` and `waterHoldingUplift` modifiers to `fieldCapacityMmForTexture`, `infiltrationCapacityMm` and `erosionLossKgHaPerYear`; add a slow-release nutrient term to `dailyNitrogenMineralizationKgHa`.
4. **Uptake (`lat.md/nutrient-herd-detail.md#Uptake shapes`)**: add an inoculant efficacy multiplier to `cropUptakeShapes` and a drought-tolerance modifier to `waterStressFactor`, gated on soil moisture and pH.
5. **Seed treatment (`lat.md/crop-operations.md#Interventions`)**: extend `plantingSeedbedFactor` with a treated-seed factor and add an operator-exposure event through `appendOwnerExposure` (`lat.md/community-welfare.md#Owner work capacity`) for hazardous handling.
6. **Work orders (`lat.md/scheduler.md#Work orders`)**: `apply_compost`, `apply_biochar`, `inoculate_seed`, `apply_inoculant` with fuel/spread logistics reusing `lat.md/engine-support.md#Effects and commands` and `lat.md/machinery-labor.md#Fuel and logistics`.
7. **Tools (`lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-catalog.md#Markets and logistics`)**: add to `fieldWorkToolEntries` and `inputsToolEntries`; expose an amendment-response estimate through `lat.md/precision-agronomy.md#Strip trials` so the agent can test efficacy.
8. **Compliance (`lat.md/compliance-trade.md#Application label checks`)**: if treated seed or biologicals carry label/restriction rules, route them through `checkApplicationLabel` rather than hard-coding.
9. **Scoring (`lat.md/validity.md#Calibration and performance`)**: calibration bands for compost/biochar yield and carbon effects; ensure amendments cannot dominate NAV without real cost (`lat.md/validity.md#Exploits, metamorphic, and counterfactual`).

## Accelerators

- `lat.md/crops.md#Tillage strategy and field plans` is the exact additive pattern: an optional field-level choice with published multipliers that defaults to legacy behaviour.
- `lat.md/precision-agronomy.md#Beneficial insects` shows how to add a bounded, paid field record with an optional trailing effect and bit-identical behaviour when absent.
- `lat.md/enterprise-economics.md#Diversified enterprises` already returns digestate nutrients through the soil path — compost/biochar can share that seam.
- `lat.md/catalog-domains.md#Registers and realism data` provides the provisional/source register needed to mark biological efficacy as uncertain rather than invented.

## Acceptance signals

- An agent that invests in compost/biochar sees a multi-year soil-health and water-holding benefit that a fertilizer-only strategy does not, but pays for it up front.
- Inoculant response depends on observed soil conditions, so soil testing changes the optimal decision.
- No-amendment runs remain bit-identical and hashes unchanged.
