# Audit 16 — The test-weight-protein farmer

Persona: a 365-day quality-focused grain agent that manages nitrogen toward a protein target, reads test weight and protein at harvest, and verifies both bands change price. Scope: test-weight/protein-to-price transmission only.

**Re-run verdict (current source): quality bands are LIVE.** Protein reaches grade through a malting override (`maltingGrade`), test weight is a direct `harvestGrade` input, both are persisted and observed, and a quality schedule tool now exists. The "no schedule tool" finding is **FIXED**. Active gaps are naming/citation and a silent feed fallback.

Design baseline: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/enterprise-economics.md`, `lat.md/nutrient-herd-detail.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Yield and protein setup](stage-2-yield-and-protein-setup.md) · [Stage 3 — Nitrogen to protein](stage-3-nitrogen-to-protein.md) · [Stage 4 — Grade formation](stage-4-grade-formation.md)
- [Stage 5 — Malting band](stage-5-malting-band.md) · [Stage 6 — Public sale](stage-6-public-sale.md) · [Stage 7 — Band discrimination](stage-7-band-discrimination.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F16-01 | High | `harvestGrade` ignores protein; the protein→grade path is the malting override. | source-verified |
| F16-02 | Medium | `yieldPotential` is yield-only; quality is a separate multiplier. | source-verified |
| F16-05 | Low | Prompt cites `crop-completion.ts#barleyProteinPctFromNitrogen`; definition is in `crop-nutrients.ts:127`. | source-verified |
| F16-04 | Low | Missing `proteinInputs` silently falls back to feed (0.7) with no notice. | source-verified |

## Now-fixed since the prior audit
- **F16-03 (was Medium, "no quality schedule / raw offers"): RESOLVED.** `get_quality_schedule` (`tools/registry/quotes.ts:354-381`) publishes `GRADE_DISCOUNTS`, `grainTestWeightBand`, `MALTING_PREMIUM_CENTS_PER_BU` and `contractFallbackFactor`; `get_spot_quote` (`quotes.ts:109`) publishes the authoritative graded quote. Observation exposes `proteinPct`, `testWeightLbPerBu`, `gradeDiscountRate` and `spotQuoteCentsPerUnit` (`observe-views.ts:656-673`). [source-verified + committed-artifact]
- **Protein reaches settlement:** `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:127`) → `maltingBarleyQuality` (`crop-quality.ts:1561`) → `maltingGrade` (`crop-completion.ts:1816-1823,2233`) → graded quote. [source-verified + runtime-probed]

## Evidence boundary
S = source-verified, R = runtime-probed, A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe; the published reference year uses seed 3.
