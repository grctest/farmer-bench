# Stage 3: Recommendation authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | MRTN read tool and fertilizer order guidance | `src/farmbench/tools/registry/observe.ts:771`, `:953`; `src/farmbench/tools/registry-work-orders.ts:1452` |
| Reachable | Latest completed soil test | `registry-work-orders.ts:1452` |
| Executed | `authoritativeCreditedNRecommendation` wraps `cornNitrogenRecommendation` | `src/farmbench/engine/nutrient-recommendations.ts:463-483` |
| Effective | Credit subtracted from the MRTN band, reported with `creditKinds` | same; `lat.md/nutrient-herd-detail.md#Recommendations` |
| Observable | `appliedNitrateCreditKgHa` and adjustments reported | `lat.md/precision-agronomy.md#Soil testing` |
| Settled | No cash | same |
| Repeatable | Same test can be read repeatedly | same |

## Trace and notes

- **F-02 (High):** the recommendation credits a test even after `settleSoilTestNitrateCredits` has already added that nitrate to the soil pool. The pool and the recommendation both count it, so the recommended N is reduced for nitrogen the crop already has *and* that was already added.
- **F-03 (Medium):** freshness is computed with different `activeGrowingConditions`: settlement uses `field.cropStand !== undefined` (`soil-test.ts:549`), the fertilizer-order path passes `false` (`registry-work-orders.ts:1452`), and the observe paths derive their own flag (`observe.ts:771`, `:953`). The same test has different credit values by path.
- The recommendation helper itself is a thin wrapper: it adds no independent value, so the prompt's "never a separate invented value" holds for the helper but not for the freshness input.

Findings: F-02, F-03.
