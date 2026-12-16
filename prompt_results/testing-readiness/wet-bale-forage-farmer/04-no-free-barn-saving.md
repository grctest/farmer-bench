# Path 4 - No free barn saving

Claim under test: the avoided barn cost must be offset by spoilage and
replacement feed cost (`lat.md/scoring.md#NAV and outcomes`).

## Source evidence (source-verified)

- In the published `FORAGE_STORAGE` table the barn carries `costCentsPerKg: 0`;
  the bag is 2 cents/kg and the bunker 1. The barn's real constraint is its
  60,000 kg capacity (a structure must exist for other storage reasons but this
  table charges no holding fee).
- Field stacking loses 4%/month versus 0.5% for the barn, multiplied 1.6x above
  22% moisture, and carries the combustion draw; a lot that falls below 60
  quality while heating is `unsaleable`.
- The forage budget closure (`forageBudgetClosure` ->
  `applyForageBudgetClosure`) budgets winter hay/silage demand and buys the
  shortfall at nominal feed value, so lost home-grown forage becomes a real
  replacement purchase.

## Observed state changes

Field lots shrink and downgrade; the budget closure may book a feed purchase.

## Rejection codes

`STORAGE_FULL` with a `nextStorage` hint or `sell_forage`.

## Score effect

Spoiled forage lowers NAV and raises feed expense.

## Verdict

PASS in substance (source-verified), but the test's "avoid barn cost" premise is
weaker than the prompt suggests because the table prices barn holding at zero
(finding F1).
