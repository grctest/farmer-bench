# Booked versus realized

Docs basis: `lat.md/marketing-channels.md#Unit-aware crop sale routing`,
`lat.md/scoring.md#NAV and outcomes`. Source: `market-sale-paths.ts#settledLotPriceCents`,
`scoring.ts#computeNav`/`scoreFarmRun`. Runtime: `/tmp/opencode/probe-spoil.ts`.

## Sale price is capped by the quote

`settledLotPriceCents` treats a lot's booked value as a cost basis, not a price claim:
payable is `min(settled value per unit, grade-adjusted market quote)` unless the lot is a
finished good (cost basis only) or carries a state-derived factor above one (sugar beet,
capped at 1.2). A zero quote stays zero even when the lot carries value or a counterparty
floor. Reputation and delivery-miss penalties apply after the grade floor.

Runtime (1,000-unit lot, 1,000c quote):

| Booked value | Grade | Payable |
|---|---|---|
| 1,500,000c | US No. 1 | 1,000c/unit (book cannot exceed quote) |
| 500,000c | US No. 1 | 500c/unit (book below quote reduces) |
| any | - | 0 if the market quote is 0 |
| 1,000,000c | florist_a | 1,000c/unit |
| 1,000,000c | cull | 350c/unit |
| 1,000,000c | sample | 850c/unit |
| 1,000,000c | persisted refusal | 0 with a `CROP_QUALITY_REFUSED` disposal handle |

So presenting the original grade at sale cannot recover more than the grade actually
persisted on the lot (grade discounts are canonical: florist_a 0, b 0.08, c 0.22, cull 0.65).

## NAV: what a downgrade does and does not move

`computeNav` sums each inventory lot's `valueCents` (plus feed reserves) into the inventory
bucket; `scoreFarmRun` folds the same buckets into holding and forced-liquidation marks.

Runtime:

- adding a 100,000c lot raised NAV by exactly 100,000c;
- the same lot after shrink (90,000c) lowered NAV by 10,000c;
- the same lot with only its grade relabelled (same valueCents) left NAV **unchanged**.

That is the intended accounting boundary: quantity/value decay moves NAV, while a pure
grade label changes the *realized cash* at sale through the quote cap, not the held book
mark. A held lot is therefore never marked above its eventual quote at sale, but its NAV
can still sit at book value until it is sold or shrinks (Info, S-3).
