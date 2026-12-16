# Path 3 - Buyer-default haircut

Claim under test: `BUYER_DEFAULT_HAIRCUT_PCT` must permanently mark the buyer
and reprice future terms (`lat.md/marketing-channels.md#Forward contracts and
collections`, `lat.md/finance.md#Credit and debt`).

## Source evidence (source-verified)

- `BUYER_DEFAULT_HAIRCUT_PCT` = 0.5 and
  `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` = 0
  (`src/farmbench/engine/marketing-contracts.ts:148,163`); the recovery share is
  documented as recalibrated together with the haircut.
- `buyerDefaultKey(contractId)` = `buyer_default:<contractId>` (`:151`),
  persisted in `programsState.applications`.
- In the deferred-payment evening pass of `settleDueForwardContracts`
  (`marketing-contracts.ts:833`): if the marker exists,
  `haircut = round(receivable * 0.5)`, `paid = receivable - haircut`, and the
  ledger posts `cash` debit paid, `marketing` debit haircut, `receivables`
  credit receivable. `receivableCents` on the contract is then set to 0.
- A default also increments `marketSalePaths.defaults`, appends the buyer to
  `blacklistedBuyers` once, and drops `counterpartyStanding[buyer]` by 25
  (`marketing-contracts.ts:958-975`), emitting `BUYER_DEFAULT` and
  `BUYER_DEFAULT_WRITE_OFF` notices when no collection is booked.
- `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:222`) returns
  `BUYER_SUSPENDED` with `appeal_contract_default` for a listed buyer, or
  `get_market_standing` for a score-band blacklist. `getBuyerStanding` folds the
  blacklist into `priceMultiplier`/`termsMultiplier` through the reputation
  score, so future terms are repriced.
- Appeal: `appeal_contract_default` restores
  `APPEAL_REPUTATION_RESTORATION_POINTS` (30) reputation points; it needs a
  stated argument plus corroborating state evidence
  (`appealEvidenceSatisfied`).

## Observed state changes

`programsState.applications` gains the default marker;
`extendedSystems.marketSalePaths` gains `defaults`, `blacklistedBuyers`, lower
`counterpartyStanding`; the ledger gains the three-leg deferred-payment entry;
notices gain `BUYER_DEFAULT` and either `COLLECTION_PENDING` or
`BUYER_DEFAULT_WRITE_OFF`.

## Rejection codes

At signing after default: `BUYER_BLACKLISTED`. At delivery:
`CONTRACT_BUYER_BLOCKED` notice (buyer suspended) - the contract is skipped
without a shortfall penalty because settlement itself is blocked.

## Score effect

The receivable (an asset) is reduced by 50%; the cash receipt is half; the
marketing account absorbs the loss. NAV falls by the haircut.

## Verdict

PASS (source-verified). The 50% loss is permanent (recovery is 0), while the
blacklist is appealable - which is the documented, evidence-gated path rather
than a silent reprieve.
