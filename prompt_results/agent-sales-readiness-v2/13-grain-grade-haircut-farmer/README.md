# Grain grade haircut — agent-readiness audit

Lens: grain grade drives a fixed sale discount, and two different grade helpers
may disagree. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Both grade helpers read one identity-checked table
and both have live settlement callers; the grade haircut is applied inside the price that settles. The gap is rounding: the elevator ticket computes
`round(price × qty × rate)` while the spot path computes
`round(price × (1 − rate)) × qty`, so the two outlets can differ by cents for
the same lot.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grade, bids and the schedule are readable. |
| 2 | Grade formation | [02-grade-formation.md](02-grade-formation.md) | Harvest/drying write the lot grade; readers use it. |
| 3 | Discount helpers | [03-discount-helpers.md](03-discount-helpers.md) | One table, two formulas, possible cent divergence. |
| 4 | Buyer quote | [04-buyer-quote.md](04-buyer-quote.md) | `sell_spot` settles the engine quote. |
| 5 | Settlement ticket | [05-settlement-ticket.md](05-settlement-ticket.md) | Haircut is a line that reduces net cash. |
| 6 | Competing helper | [06-competing-helper.md](06-competing-helper.md) | Neither helper is dead; both have callers. |
| 7 | Regrade opportunity | [07-regrade-opportunity.md](07-regrade-opportunity.md) | Drying/post-harvest can improve grade and price. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash; no committed grade probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
