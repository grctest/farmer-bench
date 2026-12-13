# Stage 4 - Blacklist

**Question:** does `buyerDefaultKey` create a marker that removes the buyer from future offers?

**Answer:** the blacklist does remove the buyer when it exists, but the marker that creates it is never written outside tests.

## What works (source-verified)

- `buyerDefaultKey(contractId)` is `buyer_default:<contractId>` (`src/farmbench/engine/marketing-contracts.ts:151-153`).
- When the marker exists, the deferred-payment branch appends the buyer to `blacklistedBuyers` (`:960-964`). A blacklisted buyer is refused at contract signing (`:486-498`, `BUYER_BLACKLISTED`) and blocked before settlement pricing (`src/farmbench/engine/buyer-standing.ts:163-176`, code `BUYER_SUSPENDED`).
- `get_market_standing` and observation expose the blacklist (`market-channels.ts:440-462`; `observe-views.ts:1488`, `:1577`).
- The checked-in test `tests/unit/engine/markets-lien-buyer-default.test.ts:218-247` injects the marker, then asserts the blacklist contains `spot_elevator` (read, not run).

## What is broken or missing for an agent

### Q35-01 - No production writer

A reference scan across `src/` finds `buyer_default:` only in readers (`marketing-contracts.ts:183`, `:855-857`; `observe-views.ts:1461-1470`), the clear helper (`marketing-contracts.ts:308-320`), and the key builder. Tests write it by hand. `lat.md/marketing-channels.md` says buyer nonpayment is not reachable end-to-end.

### Q35-04 - A score-band blacklist has no appeal path

`buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:130-176`) distinguishes a persisted-list blacklist (appealable) from a reputation-band blacklist (not appealable; it points at `get_market_standing`). `appeal_contract_default` requires the buyer to be in `blacklistedBuyers` (`market-channels.ts:285-294`), so a band-only blacklist cannot be appealed even though the description says "Appeal a blacklist".

**Fix:** give a band blacklist an appeal path or document the distinction in the tool description and observation.

## Evidence

- Source symbols: `buyerDefaultKey`, `blacklistedBuyers`, `buyerStandingBlock`, `clearBuyerDefaultMarkers`.
- Live-caller chain: marker read (`marketing-contracts.ts:855`) -> blacklist write (`:960-964`) -> sign refusal (`:486-498`) / standing block (`buyer-standing.ts:163-176`).
- No dispatcher probe was run.
