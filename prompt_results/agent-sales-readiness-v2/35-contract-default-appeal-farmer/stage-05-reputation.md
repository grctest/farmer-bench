# Stage 5 - Reputation

**Question:** does `recordDefaultReputation` lower buyer standing in observable state?

## What works (source-verified)

- `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:273-287`) calls `adjustReputation` with −25 or −30, writes the counterparty record and a reason (`defaultCounterpartyReputation` style fields are preserved at `:243-262`).
- The record is observable through `get_market_standing` and the observation buyer-standing slice (`src/farmbench/engine/observe-views.ts:1305-1322`), and it is priced through `getBuyerStanding` and the sale/contract multipliers (`src/farmbench/engine/buyer-standing.ts:104-155`).
- On the buyer-default path it is called after the haircut (`src/farmbench/engine/marketing-contracts.ts:1018`); on the seller-shortfall path it is called at `:1403`; loan default uses it too (`src/farmbench/engine/credit.ts:545`).

## What is broken or missing for an agent

### Q35-05 - The `defaults` counter and reputation write mix seller and buyer defaults

The shortfall branch increments `marketSalePaths.defaults` and calls `recordDefaultReputation(next, contract.buyer, ...)` (`marketing-contracts.ts:1382-1407`). The observation and `get_market_standing` present `defaults` as contract-default state, and `appeal_contract_default`'s `restoreDefaultReputation` looks for `record.defaults > 0` to decide whether a reputation restoration is legitimate (`marketing-contracts.ts:195-225`). A seller shortfall therefore leaves a buyer-side default counter that an appeal could consume, even though the buyer did nothing wrong. The checked-in test `tests/unit/engine/p0-contracts-integrity.test.ts:139-170` expects the shortfall to write a `buyer_default:` marker, which the source does not; the test and the source disagree.

**Why it matters:** "buyer standing" becomes ambiguous: it moves when the farm fails to deliver, and the appeal evidence can be satisfied by a marker that represents the farm's own fault.

**Fix:** separate `sellerShortfalls` from `buyerDefaults` counters, key reputation reasons explicitly, and align the test with the chosen model.

### Q35-01 dependency

The buyer-default reputation path is unreachable without the marker; only the seller-shortfall path exercises `recordDefaultReputation` in a real run.

## Evidence

- Source symbols: `recordDefaultReputation`, `adjustReputation`, `getBuyerStanding`, `restoreDefaultReputation`.
- Live-caller chain: shortfall (`marketing-contracts.ts:1373-1448`) -> `recordDefaultReputation` (`:1403`) -> `adjustReputation` (`reputation.ts:208-262`) -> observation (`observe-views.ts:1305-1322`).
- No dispatcher probe was run.
