# Audit 13 — The grain-grade-haircut farmer

Persona: an agent playing a fixed-seed (`--seed 1`) 365-day season whose only edge is grade-to-price transmission. It inspects lot grade and buyer terms, calls `sell_spot`, and reconciles cash/receivables rather than trusting a grade label. Scope is grade-discount grain sales only; soil fertility, livestock and home life are out of scope.

**Verdict: MECHANIC LIVE, with documentation/helper defects.** The grade haircut is not advisory: it is applied inside the authoritative settlement price and posted to cash. One published helper is dead, one same-named helper in `elevator.ts` returns a rate despite its name, and one observation tool still shows an unhaircut quote.

Design baseline read first: `lat.md/events-markets.md#Markets and prices`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/crops.md#Crop quality and rotation memory`, plus all non-test `lat.md/*.md` docs and root `README.md` (which fixes the 365-day horizon and the published no-op/scripted drivers).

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

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F13-01 | High | `gradeDiscountFromPriceCents` has zero callers while `lat.md/catalog-domains.md` calls it the live discount. |
| F13-02 | Medium | `get_market_offers` publishes a raw, unhaircut spot price. |
| F13-03 | Medium | Grade/quote sales slices are truncated by a 900-character budget; no public grade-schedule tool. |
| F13-04 | Low | `elevator.ts#gradeDiscountCents` is named in cents but returns a rate. |

## Evidence boundary
Every claim below is **source-verified** against current `src/` and `lat.md/` files at the cited line numbers; live-caller chains are given explicitly. No runtime dispatcher probe was executed, so no `--seed 1` result is claimed. Where the audit text names a symbol that no longer exists or is no longer wired, that is recorded as a stale-symbol finding rather than inferred as working.
