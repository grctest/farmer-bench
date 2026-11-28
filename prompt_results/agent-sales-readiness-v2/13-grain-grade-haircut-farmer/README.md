# Audit 13 — The grain-grade-haircut farmer

Persona: an agent playing a 365-day season whose only edge is grade-to-price transmission. It inspects lot grade and buyer terms, calls `sell_spot`, and reconciles cash/receivables rather than trusting a displayed label. Soil fertility, livestock and home life are out of scope.

**Re-run verdict (current source): MECHANIC LIVE.** The suspected advisory seam is closed: the grade haircut is inside the authoritative settlement price and posted to cash. The prior High finding (a "dead" discount helper) is now **FIXED** — `gradeDiscountFromPriceCents` has a live ticket-line caller. Five residual findings are observation/schema polish, not money-flow defects.

Design baseline read first: `lat.md/events-markets.md`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/crops.md#Crop quality and rotation memory`, all non-test `lat.md/*.md` docs and root `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Grade formation](stage-2-grade-formation.md)
- [Stage 3 — Discount helpers](stage-3-discount-helpers.md)
- [Stage 4 — Buyer quote](stage-4-buyer-quote.md)
- [Stage 5 — Settlement ticket](stage-5-settlement-ticket.md)
- [Stage 6 — Competing helper](stage-6-competing-helper.md)
- [Stage 7 — Regrade opportunity](stage-7-regrade-opportunity.md)
- [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F13-02 | Medium | `get_market_offers` still publishes a raw, unhaircut `spotPriceCents`. | source-verified |
| F13-03 | Medium | 900-char sales-slice budget can drop the whole `saleableLots` grade/quote slice. | source-verified |
| F13-04 | Low | Same-named helpers disagree in units (`elevator.ts` rate vs market-sale-paths cents). | source-verified |
| F13-05 | Low | `priceCents` still advertised in the `sell_spot` fallback schema but rejected at invoke. | source-verified |

## Now-fixed since the prior audit
- **F13-01 (was High) — resolved:** `gradeDiscountFromPriceCents` is live at `src/farmbench/tools/registry/logistics.ts:1735-1739`; the haircut itself is applied by `qualityAdjustedPriceCents` at `src/farmbench/engine/market-sale-paths.ts:215-218`. [source-verified + runtime-probed]
- **Grade schedule tool:** `get_quality_schedule` (`src/farmbench/tools/registry/quotes.ts:357`) publishes `GRADE_DISCOUNTS`; `get_spot_quote` (`:109`) publishes the authoritative quote. The prior "no schedule tool" finding is resolved. [source-verified]
- **Saleable-lot observation:** `buildObservation` now includes `grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `spotQuoteCentsPerUnit` and `enablingTool` (`observe-views.ts:656-680`); asserted by committed test `tests/unit/observation-completeness-sales.test.ts:53-73`. [committed-artifact]

## Evidence boundary
Claims are labelled **source-verified** (direct read of current `src/`/`lat.md`), **runtime-probed** (Node native-TS execution of engine helpers), or **committed-artifact** (published reference/test artifact). No fresh 365-day `--seed 1` dispatcher run was executed in this re-audit; the published reference year uses seed 3.
