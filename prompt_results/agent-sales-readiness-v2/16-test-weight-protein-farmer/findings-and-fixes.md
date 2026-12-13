# Findings and fixes - test weight / protein

Severity: **High** = wrong money or blocked loop; **Medium** = quality band does not reach price as documented; **Low** = projection/consistency. Evidence is source-level with live-caller chains; no runtime probe was run (rerun rules).

## F-16-01 - Medium - `harvestGrade` ignores protein; protein grading is a barley-only bolt-on

**Evidence.** `src/farmbench/engine/harvest.ts#harvestGrade(moisturePct, testWeightLbPerBu, maxMoisturePct, minTestWeight, topGradeFloorLbPerBu)` has no protein parameter. Protein reaches grade only through `src/farmbench/engine/crop-completion-harvest.ts:774-789` (`maltingBarleyQuality`) folded into `worstGrade` at lines 1336-1352. `lat.md/crops.md` names `harvestGrade` as the harvest-grade authority.

**Impact.** For every crop except barley, stored protein never affects grade or price; the doc promises a protein-sensitive grade that does not exist. Even for barley, the grade is formed outside the named authority.

**Fix.** Add an optional protein-band input to `harvestGrade` (per-crop band from the catalog) and route the malting band through it, or correct `lat.md/crops.md` and document the separate malting fold.

## F-16-02 - Medium - Malting premium is paid only on elevator/specialty settlement, not spot

**Evidence.** `MALTING_PREMIUM_CENTS_PER_BU` (150) applied in `src/farmbench/tools/registry/logistics.ts:1831-1846` and `src/farmbench/tools/registry/markets-specialty.ts:1555`. `sell_spot` prices through `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, which applies only the grade multiplier (`malting` = 0 haircut, `feed` = 0.12), no premium.

**Impact.** The same malting-quality lot pays differently by outlet; hitting the band is rewarded only if the agent chooses `settle_elevator`/specialty, and the observation does not say so.

**Fix.** Put the band premium in the shared pricing helper (grade-linked premium), or document and surface the outlet requirement (`enablingTool: settle_elevator`) on the lot.

## F-16-03 - Low - Protein projections can diverge from the stored value

**Evidence.** `src/farmbench/tools/registry/observability.ts:2160-2165` accepts caller `soilNSupplyLbAc` in `get_malting_n_guidance`. `src/farmbench/engine/crop-operations.ts:639-663` stores protein from per-pass uplift-weighted N, while `src/farmbench/engine/crop-completion-harvest.ts:762-772` falls back to raw cumulative N with one timing uplift.

**Impact.** The readout can show any band the caller chooses, and a missing persisted protein recomputes to a different number than the field showed. No cash is minted, but the N decision can be misled.

**Fix.** Always derive soil N from `field.soil` when a field is named, and persist the effective N so the fallback is identical.

## F-16-04 - Low - Observation quote and sale price can differ by the lot value factor

**Evidence.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:639-647` passes `settledValueFactor` with `stateDerivedValueFactor: true`, so `settledLotPriceCents` can pay `basePrice x factor` up to 1.2 (`market-sale-paths.ts:682-690`). `src/farmbench/engine/markets.ts#spotQuoteForLot` (lines 891-893) and `settle_elevator` (`logistics.ts:1767-1774`) pass the factor without the flag, so they cap at the grade quote.

**Impact.** The displayed quote understates what `sell_spot` may pay for a high quality-factor lot, and `settle_elevator` pays less than `sell_spot` for the same lot.

**Fix.** Pass the same flag everywhere or drop it from the tool; one pricing entry point for quote and sale.

## F-16-05 - Low - Harvest summary omits protein

**Evidence.** `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` rows carry moisture/grade/test weight but no protein (`HarvestSummaryRecord`, `src/farmbench/engine/state/types.ts`).

**Impact.** The year recap cannot show the protein outcome that drove malting grade and premium.

**Fix.** Add optional `proteinPct` to the record and populate it from `harvestReport.proteinPct`.
