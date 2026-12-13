# Stage 1 - Orientation

**Question:** do observation and market reads expose forward offers, all four variants and their fee bands?

**Answer:** yes, through two read-only tools and the observation contracts slice.

## What works (source-verified)

- `get_contract_terms` (`src/farmbench/tools/registry/quotes.ts:725-780`) returns every open contract (or one by id) with its stored terms, live spot, forward offer, the published fee bands, a force-majeure claim status and enabling tools for roll/cancel.
- `get_contract_settlement` (`quotes.ts:781-820`) returns pricing variant, price, delivered/shrunk/dried quantities, shortfall, settlement cents, receivable, status and an enabling tool.
- The observation contracts slice (`src/farmbench/engine/observe-views.ts:1465-1495`) publishes the fee-band menu, the sum of settlement receipts, default markers and blacklisted buyers when contracts or markers exist; the sales slice publishes buyer standing multipliers (`:1305-1322`).
- `sign_marketing_contract`'s description names all five stored variants (`forward`, `deferred_pay`, `hta`, `basis`, `min_price`) and the readouts resolve them through `contractPricingType` (`src/farmbench/engine/markets.ts:248-252`).
- `lat.md/marketing-channels.md` (`Forward contracts and collections`) and `lat.md/events-markets.md` (`Contracts and futures`) describe the same surface.

## What is broken or missing for an agent

- **Fee bands are shown for fees that are never charged (P34-01).** The menu includes HTA lock and basis lock fees (`src/farmbench/engine/marketing-contracts.ts:57-90`) that no signing or pricing path posts (see [stage-03-fees.md](stage-03-fees.md)).
- **`get_contract_terms` can throw for an unquoted crop (P34-07).** It maps each contract through `forwardOfferPriceCents(spotCents)` (`quotes.ts:737-744`), which throws a `RangeError` when spot is zero or not positive (`marketing-contracts.ts:395-408`). A contract on a crop with no market quote makes the whole read fail.
- **The stored price is not the settlement price for an unpriced HTA.** The row shows `priceCentsPerUnit` (signing-day spot), while settlement floats to delivery spot (`marketing-contracts.ts:1127-1128`); the readout does not flag that.

## How to fix

- Charge the HTA/basis lock fees or remove them from the menu.
- Make `get_contract_terms` return `offerCents: null` (or skip the field) when spot is not positive instead of throwing.
- Label an unpriced HTA's stored price as `signingSpotCents` and publish the settlement rule in the row.

## Evidence

- Source symbols: `get_contract_terms`, `get_contract_settlement`, `contractFeeBandMenu`, `forwardOfferPriceCents`.
- Live-caller chain: `quotesToolEntries` -> `get_contract_terms` (`quotes.ts:725`) -> `state.market.contracts`; observation -> `buildSalesObservationSlices` (`observe-views.ts:1465-1495`).
- No dispatcher probe was run.
