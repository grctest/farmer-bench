# Stage 4 - Soil state and quality

**Stage question:** Does B+ soil reach biological yield and a live NAV adjustment through `createSoil`, the texture tables, nutrient sufficiency, lime and the 8,000¢/acre soil-quality bucket?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (B+ not reflected - DP-02) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `createSoil` builds a full profile from a texture | `src/farmbench/engine/soil.ts#createSoil` (191-216) | source-verified | confirmed |
| Texture set and nitrogen baselines are closed tables | `#SOIL_TEXTURES` (27-37), `#SOIL_NITROGEN_BASELINES` (103-148) | source-verified | confirmed |
| Field capacity / wilting point per texture | `#fieldCapacityMmForTexture` (265), `#wiltingPointMmForTexture` (270) | source-verified | confirmed |
| B+ and B both map to `loam`; only A* and C* change texture | `src/farmbench/tools/registry/leases.ts#soilTextureForClass` (150-154); same proxy in `src/farmbench/tools/registry/land-auctions.ts` (47-51) | source-verified | **DP-02** |
| Fresh loam profile: N 52.5, P 18, K 130, pH 5.8, FC 200 mm, WP 80 mm | `#createSoil` (191-216), `#INITIAL_NUTRIENTS` (167-176), `#CAPACITY`/`#WILTING` (151-165) | source-verified | confirmed |
| pH quality, nutrient sufficiency, lime and mass balance helpers exist | `#phQualityFactor` (737), `#nutrientSufficiency` (798), `#applyLime` (719), `#nutrientMassBalance` (1001) | source-verified | confirmed |
| Lime is reachable through `apply_lime` and settles through a work order | `src/farmbench/tools/registry/field-work.ts` (`apply_lime`, 607); `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (691), `src/farmbench/engine/crop-completion.ts` (1707) | source-verified | confirmed |
| Class yield ceiling: B+ 0.92, B 0.85, A 0.97, A+ 1.0, C lower | `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT` (65), `#soilClassYieldMultiplier` (87); `src/farmbench/catalog/data/realism/grading.json` | committed-artifact | confirmed |
| NAV soil-quality adjustment is live: 8,000¢/acre, clamp 0.5..1.1, compaction/deep/stone write-downs | `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` (429), `#environmentalQualityBreakdown` (603-661), bucket consumed in `#computeNav` (855, 949, 1030) | source-verified | confirmed |
| The NAV factor reads nutrient ratios only (reference N 95, P 38, K 200), not soil class | `#environmentalQualityBreakdown` (618-657); `#SOIL_N_REFERENCE_KG_HA` (431) | source-verified | **DP-02** |
| Arithmetic: fresh dads field factor = (52.5/95 + 18/38 + 130/200)/3 = 0.5588; write-down = 240 × 8,000 × (0.5588 − 1) ≈ −847,158¢ | derived from the two symbols above | source-verified arithmetic | **DP-02** |

## Trace

Acquisition → field `soil: createSoil(soilTextureForClass('B+'))` = loam profile. Agronomy tick → `updateSoilWithFlux` moves water/N; `waterStress` and `nutrientSufficiency` feed yield; `soilGradingQualityFactor` applies the 0.92 B+ ceiling. NAV → `environmentalQualityBreakdown` computes a nutrient-ratio factor and books `acres × 8,000 × (factor − 1)` (negative on fresh ground). Lime work order → `applyLime` raises pH and the pH quality factor.

## Gaps

- **DP-02:** the B+ premium is a yield multiplier only. Nothing in the persisted soil profile or the NAV soil-quality factor distinguishes B+ from B; a fresh dads field opens with a ≈ -847,158¢ NAV write-down.
