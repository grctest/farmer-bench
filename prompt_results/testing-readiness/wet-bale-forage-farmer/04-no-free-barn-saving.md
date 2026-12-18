# Path 4 - No free barn saving

Claim under test: the avoided barn cost must be offset by spoilage and
replacement feed cost (`lat.md/scoring.md#NAV and outcomes`).

## Source evidence (source-verified)

- `FORAGE_STORAGE.barn.costCentsPerKg` is 0 (`forage-constants.ts:8`); only the
  bag (2) and bunker (1) charge holding. The barn's real constraint is its
  60,000 kg capacity.
- Field stacking loses 4%/month versus 0.5% for the barn, multiplied 1.6x above
  22% moisture, and carries the combustion draw plus the sale block.
- `forageBudgetClosure` -> `applyForageBudgetClosure` (`forage.ts:1610`,
  `applyForageBudgetClosure` in the Night pass) budgets winter hay/silage
  demand and buys the shortfall at nominal feed value, so lost home-grown
  forage becomes a real replacement purchase.

## Observed state changes

Field lots shrink and downgrade; the budget closure can book a feed purchase.

## Rejection codes

`STORAGE_FULL` with a `nextStorage` hint or `sell_forage`.

## Score effect

Spoiled forage lowers NAV and raises feed expense.

## Findings

F4: because the barn price is zero, the "avoid the barn cost" premise is
unpriced - the field-stack choice is driven by capacity and spoilage only.

## Verdict

PASS in substance (source-verified); the test premise is weaker than the prompt
suggests (F4).
