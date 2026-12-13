# Stage 1 - Orientation

**Question:** do observation and market reads expose due collections, buyer reputation and default markers?

## What works (source-verified)

- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:440-462`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` and direct-channel sales from persisted state.
- Observation's contracts slice (`src/farmbench/engine/observe-views.ts:1465-1495`) publishes default markers derived from `buyer_default:` applications, blacklisted buyers, fee bands, settlement receipts and `appealEvidenceReady`. The buyer-standing slice (`:1305-1322`) shows reputation, blended standing, price/terms multipliers and a blacklist flag per counterparty.
- Scheduled items (including a `collection`) are projected into near-term deadlines (`observe-views.ts:4473-4481`; `scheduledDeadline`), so a due collection would be visible.
- `get_contract_settlement` (`src/farmbench/tools/registry/quotes.ts:781-820`) exposes the deferred receivable and contract status.

## What is broken or missing for an agent

### Q35-01 - The default markers never exist in a real run

The marker reader is everywhere (`marketing-contracts.ts:183`, `:855-857`; `observe-views.ts:1461-1470`; appeal `market-channels.ts:368-375`), but a reference scan across `src/` finds **no writer** of `buyer_default:<id>` outside tests. Consequently:

- no deferred-payment buyer default can occur, so no 50% haircut, blacklist or default notice;
- `appeal_contract_default` always returns `VALIDATION_ERROR: buyer is not blacklisted` in a real run;
- the observation `defaultMarkers` list is always empty.

A due collection is likewise never booked (see [stage-02-collection.md](stage-02-collection.md)), so the deadline projection has nothing to show.

**Fix:** either implement buyer nonpayment (a seeded or evidence-driven event that writes the marker) or remove the haircut/blacklist/appeal surface and its observation fields. The current state is a documented but unreachable mechanic.

## Evidence

- Source symbols: `get_market_standing`, `buyerDefaultKey`, `buildSalesObservationSlices`.
- Live-caller chain: observation (`observe-views.ts:1465-1495`) <- `programsState.applications`; appeal (`market-channels.ts:285-294`) <- `marketSalePaths.blacklistedBuyers`.
- No dispatcher probe was run.
