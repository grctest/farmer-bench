# Barley (`barley`) — FarmBench individual-entity readiness audit

- **Entity:** `barley` field crop, display name `Barley (spring type)`.
- **Prompt:** `prompts/plan-prompt/crops-11-barley.md`.
- **Output folder:** `prompt_results/entity-readiness/crops/barley/`.
- **Evidence base:** current TypeScript under `src/farmbench` plus catalog JSON, read directly. `lat.md` design docs were read as intent; source is treated as truth. No prior audit established status.
- **Fixed frame:** seed `farmbench` (engine default), default ruleset/catalog, default opening scenario, 365-day four-phase horizon. No runtime was executed; runtime claims are **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the barley identity, 90 lb/ac seed, dual malting/feed market, N→protein conversion, malting quality gate and storage/DON chain are present and source-wired. However the malting grade is decided on field harvest moisture (typically 16–20%) against a 13.5% storage limit before drying, which makes malting grade effectively unreachable for a normally-timed harvest (B-01). Germination is taken from the seed lot rather than the harvested grain (B-02), and protein is only recorded on N fertilize passes (B-03).
- **Economic viability:** **not established.** The catalog's 95 bu/ac × 450¢/bu (~$427/ac) is a stale illustration, not realised revenue; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Headline |
|---|-------|---------|----------|
| 01 | Identity, catalog and discovery | Partially functional | Identity and 90 lb/ac resolve; `fs25_reference` provenance is labelled; final-planting day is now surfaced by `get_crop_guide` (B-05 invalidated). |
| 02 | Site and soil | Partially functional | Shared soil/rotation pressure path; Fusarium host group present; no barley-specific display proof. |
| 03 | Nutrition | Partially functional | N/P/K uptake wired; `barleyProteinPctFromNitrogen` only recorded on fertilize passes. |
| 04 | Weather and climate | Partially functional | 4/28/1100 GDD, small-grain Ky, crusting/heat/frost helpers; Fusarium humidity gate not verified. |
| 05 | Management practices | Partially functional | Interventions mutate state; mulch bonus and straw residue generic. |
| 06 | Planting calendar | Functional (source) | Mar 20–Apr 25, optimum Mar 25–Apr 10, 4 °C gate, final day 125, replant trigger. |
| 07 | Growth and monitoring | Partially functional | Phenology advances; protein projection exists via observability; not probed. |
| 08 | Harvest timing | Partially functional | 16–20% typical, 15% severe gate, 48 lb/bu; drydown/discount wired. |
| 09 | Harvest execution and grading | **Not functional for malting** | Malting is graded on field moisture >13.5% → feed before drying (B-01). |
| 10 | Sale economics | Partially functional | Grade discounts and 0.8× fallback apply; malting premium only on contract channel. |
| 11 | Storage and spoilage | Partially functional | Night shrink/spoilage/DON wired; 48 lb/bu profile drives coefficient. |
| 12 | Unsellable and failed output | Partially functional | Feed fallback and refusal codes; DON rejection cannot pay malting. |
| 13 | Profit, invariants and repeatability | Not verifiable | Requires a fixed-seed run. |

## Top findings

- **B-01 (High)** Malting barley is graded at harvest using field moisture (`harvestMoisturePct`, typically 16–20%) against the 13.5% malting limit, and the resulting `feed` grade is baked into the lot before drying; drying cannot restore `malting`. `src/farmbench/engine/crop-completion-harvest.ts:773`.
- **B-02 (Medium)** Malting germination is `resolvedSeedGerminationPct` of the planted seed lot, not the harvested grain's germination. `src/farmbench/engine/crop-completion-harvest.ts:755`, `src/farmbench/engine/crop-completion.ts:380`.
- **B-03 (Medium)** Protein is only recorded when N is applied to a barley stand (`isNitrogen && field.cropStand?.cropId === 'barley'`); pre-plant N or adequate soil N without a fertilize pass leaves `proteinInputs` undefined and forces feed at a 0.7 value factor. `src/farmbench/engine/crop-operations.ts:573`, `src/farmbench/engine/crop-completion-harvest.ts:790`.
- **B-04 (Medium)** Barley test-weight grade floor is `base−2 = 46 lb/bu`, below the published 48 lb/bu band. `src/farmbench/engine/crop-quality.ts#grainTestWeightBand`.
- **[INVALIDATED] B-05 (Low)** ~~`get_crop_guide` does not publish barley's day-125 final-planting deadline.~~ Current source publishes `finalPlantingDay` for every crop (`src/farmbench/tools/registry/observability.ts:1787`).

## Documents

- `stage-01-identity-catalog-discovery.md`
- `stage-02-site-and-soil.md`
- `stage-03-nutrition.md`
- `stage-04-weather-and-climate.md`
- `stage-05-management-practices.md`
- `stage-06-planting-calendar.md`
- `stage-07-growth-and-monitoring.md`
- `stage-08-harvest-timing.md`
- `stage-09-harvest-execution-and-grading.md`
- `stage-10-sale-economics.md`
- `stage-11-storage.md`
- `stage-12-unsellable-output.md`
- `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

## Enhancement pass

Verdict unchanged: **Partially functional** (technical) / economic viability not established. Re-verification against current source: 6 confirmed / 0 corrected / 1 invalidated / 0 new. B-05 is invalidated because `get_crop_guide` now publishes `finalPlantingDay` for every crop (`observability.ts:1787`); B-01/B-02/B-03/B-04/B-06 were re-confirmed at their current lines, with the B-01 and B-04 fixes tightened for regression safety. Runtime not re-probed.
