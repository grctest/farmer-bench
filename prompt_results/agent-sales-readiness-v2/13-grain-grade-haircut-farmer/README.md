# Grain grade haircut — agent-sales-readiness-v2 audit

**Scenario:** `13-grain-grade-haircut-farmer` (re-run; this folder was overwritten by the
current audit).
**Lens:** grain grade drives a fixed sale discount, and two different grade helpers may
disagree.
**Persona:** an AI agent playing one fixed-seed 365-day season through the public tool
surface, inspecting grade and buyer terms before committing a lot, selling through
`sell_spot`, and trusting settled cash/receivables over a displayed grade label.

## Verdict

**READY-WITH-GAPS.** The core value flow is real: a lot's grade reads the one canonical
discount table (`engine/grade-discounts.ts#GRADE_DISCOUNTS`), the haircut is applied
inside the per-unit price that `sell_spot`, `settle_elevator`, forward delivery and direct
channels actually pay, caller-supplied prices are refused, and drying/post-harvest care is
a priced grade lever. The gaps are attribution and observability, not minting:

1. the elevator's printed `grade_discount` line is a residual that also contains the
   reputation/terms adjustment (equal to the true grade haircut only at neutral standing);
2. `settle_elevator` applies reputation **twice** to the same price (price multiplier
   inside `settledLotPriceCents` plus the terms multiplier afterwards), while `sell_spot`
   applies it once;
3. `sell_spot` reports the pre-resolution grade, which can be better than the grade that
   actually priced the sale;
4. the lot's book value caps the payable price, so some grade improvements change the
   grade but not the cash.

## Stage documents

| # | Stage | Document | Verdict | Headline |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Works with gaps | Grade, per-lot quote and the full discount schedule are readable pre-sale; buyer bids are not in the observation slice. |
| 2 | Grade formation | [02-grade-formation.md](02-grade-formation.md) | Works | Harvest/drying/post-harvest write a grade on the lot and every reader reads the persisted value. |
| 3 | Discount helpers | [03-discount-helpers.md](03-discount-helpers.md) | Works with gaps | One table, two formulas: they diverge by rounding (up to hundreds of cents at 1,000 bu). |
| 4 | Buyer quote | [04-buyer-quote.md](04-buyer-quote.md) | Works | `sell_spot` settles the engine quote and hard-refuses caller price arguments. |
| 5 | Settlement ticket | [05-settlement-ticket.md](05-settlement-ticket.md) | Works with gaps | The haircut lands in cash/receivables, but the ticket's grade line misattributes reputation and `sell_spot` has no ticket at all. |
| 6 | Competing helper | [06-competing-helper.md](06-competing-helper.md) | Works with gaps | Neither helper is dead, but `gradeDiscountFromPriceCents` reaches only a display field, never payment. |
| 7 | Regrade opportunity | [07-regrade-opportunity.md](07-regrade-opportunity.md) | Works with gaps | `dry_batch` can lift `high moisture` to `US No. 1` and the quote rises, but the book-value cap can swallow the gain. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Gaps | Committed artifacts show grade-bearing lots paying cash; no artifact isolates grade from price on one lot. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes.

## Method and evidence labels

- **source-verified** — read in this checkout and traced through live callers.
- **helper-probe** — `bun -e` executed against the real engine modules (pure helpers, no
  test runner, no simulation): rounding grid, book-value cap, ticket/reputation table,
  public-barrel name collision.
- **committed-artifact** — numbers taken from a committed reference artifact
  (`docs/reference/scripted-year-baseline.json`), not re-run here.
- **runtime season probe** — **none**. The operator forbids running the test suite or a
  full 365-day simulation for compute reasons, so this audit cites source chains,
  committed fixed-seed artifacts and lightweight helper probes instead. No live model
  provider was invoked.

Every finding in [findings-and-fixes.md](findings-and-fixes.md) carries one of these
labels plus a `file#symbol` location and its caller chain.
