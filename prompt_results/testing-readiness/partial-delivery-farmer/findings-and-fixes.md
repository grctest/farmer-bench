# Findings and fixes

Re-derived 2026-12-29 for `prompts/testing_prompts/19-partial-delivery-farmer.md` from the current source and a `--seed 1` dispatcher probe. Evidence classes: `runtime-probed`, `source-verified`, `doc`.

## Verdict summary

- **PASS**: fractional head rejection (`removeHeadAndValue` + all handler boundaries), exact value conservation, invariants/ledger balance after rejection, session recovery.
- **FAIL**: blacklist-before-quote on livestock product sales, live-head sales/culls and the spot quote tool; single-accessor compliance in `spotQuoteForLot`.

## Findings (ranked by severity)

### F1 — High — `sell_product` accepts a sale to a blacklisted processor

- **Observed** (`runtime-probed`, seed 1): with `blacklistedBuyers: ['processor']` and a traceable egg lot, `sell_product { product: 'eggs', quantity: 12 }` returned `ok: true, code: 'OK', revenueCents: 331, netRevenueCents: 330`. The same result occurred with `processor` reputation score 0 (band blacklist) and with `channel: 'processor', pickupDay: 5`.
- **Why** (`source-verified`): `src/farmbench/tools/registry/markets.ts#sell_product` (line 1372) delegates livestock products to `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (line 481). Neither function imports or calls `buyerStandingBlock`; no file under `src/farmbench/tools/livestock/` references `buyerStandingBlock` (grep: 0 matches). `sellLivestockProduct` does not read buyer standing at all, so blacklist, delivery standing and compliance are all bypassed.
- **Exact fix**:
  - In `sellLivestockProduct` (`registry-livestock-sales.ts`, after resolving `productId`/`channel` and before the inventory/lot checks at line ~700), resolve the buyer key:
    - `channel === 'processor'` or `schedulePickup` → `processorReputationKey(context?.catalog?.markets.processors?.[0]?.id)`.
    - otherwise → `'livestock_buyer'`.
  - Call `buyerStandingBlock(state, buyerKey)` and return `{ state, code: block.code, data: { productId, buyer: buyerKey, enablingTool: block.enablingTool } }` on non-null.
  - Also apply this in the `sell_product` wrapper before residue/inventory work so a blacklisted processor is refused before any book-value removal or residue draw.

### F2 — High — live-head sale and cull accept a blacklisted buyer

- **Observed** (`runtime-probed`, seed 1): with `blacklistedBuyers: ['livestock_buyer']`, `manage_livestock { action: 'sell', herdId: 'H-001', head: 1 }` returned `ok: true, code: 'OK', priceCentsPerHead: 124, netRevenueCents: 118` and moved the herd 60 → 59 (48000 → 47200). With `livestock_buyer` score 0 the same call returned `OK`. `cull_livestock { herdId: 'H-001', headCount: 1 }` also returned `OK` (`payoutCents: 116`).
- **Why** (`source-verified`):
  - `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (line 2865) calls `getBuyerStanding(state, 'livestock_buyer')` only to derive `commissionBps`; no `buyerStandingBlock` guard exists. The same function later calls `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)`, so the standing key is a real counterparty.
  - `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` (line 2690) checks the livestock sale gate, lot safety and honey trade, but not buyer blacklist.
  - `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (line 997) never reads standing at all.
  - Auction and processor paths in `src/farmbench/tools/livestock/registry-livestock-depth.ts` (lines 276, 519) also call `removeHeadAndValue` without a standing block.
- **Exact fix**:
  - In `sellLivestock`, immediately after the `head` validation (line ~2853), call `const standingBlock = buyerStandingBlock(state, 'livestock_buyer')`; if non-null return `{ state, code: standingBlock.code, data: { herdId, buyer: 'livestock_buyer', enablingTool: standingBlock.enablingTool } }`.
  - In `cull_livestock`, before `removeHead` (line 1070), add the same `buyerStandingBlock(state, 'livestock_buyer')` guard (the cull settles at a buyer-independent price today, so either add the guard or explicitly document that culls have no counterparty and remove the implicit buyer implication).
  - In `registry-livestock-depth.ts` auction/processor handlers, add `buyerStandingBlock` on the resolved auction buyer / processor standing key before `removeHeadAndValue`.

### F3 — Medium — `get_spot_quote` quotes a blacklisted buyer

- **Observed** (`runtime-probed`, seed 1): with `blacklistedBuyers: ['elevator']`, `get_spot_quote { lotId: 'L-CORN-PROBE' }` and `{ lotId, buyerId: 'elevator' }` returned `ok: true, code: 'OK', priceCentsPerUnit: 450`, while `buyerStandingBlock(state, 'elevator')` returned `BUYER_SUSPENDED`.
- **Why** (`source-verified`): `src/farmbench/tools/registry/quotes.ts#getSpotQuote` (line 107) calls `spotQuoteForLot` and returns `OK` with no blacklist check. `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 860) never calls `buyerStandingBlock` or `getBuyerStanding`.
- **Exact fix**:
  - In `getSpotQuote`, resolve the buyer (`stringArgAny(input, 'buyerId', 'buyer') || COUNTERPARTY.elevator`), call `buyerStandingBlock(state, buyerId)` **before** `spotQuoteForLot`, and return `{ state, code: block.code, data: { lotId: lot.id, buyer: buyerId, enablingTool: block.enablingTool } }` on non-null.
  - Consider the same guard inside `spotQuoteForLot` so non-tool callers (observation views, market-system quotes) cannot surface a quote for a blacklisted counterparty.

### F4 — Medium — `spotQuoteForLot` and logistics settlement bypass `getBuyerStanding`

- **Observed** (`runtime-probed`, seed 1): with regulator score 0, `getBuyerStanding(state, 'elevator').priceMultiplier === 0.9875` but `spotQuoteForLot(state, 'L-CORN-PROBE', 'elevator').priceCentsPerUnit === 450` (no compliance reduction), while `sell_spot` applied the compliance multiplier (454 vs 460 cents/bu). With neutral regulator score the two agree.
- **Why** (`source-verified`):
  - `src/farmbench/engine/markets.ts#spotQuoteForLot` line 883 uses `getReputationScore(state, buyerId)` and passes `counterpartyScore` into `settledLotPriceCents`, where `reputationPriceMultiplier(input.counterpartyScore)` is applied (`src/farmbench/engine/market-sale-paths.ts:796-801`). It skips `deliveryStanding` and `regulatorComplianceFactor`.
  - `src/farmbench/tools/registry/logistics.ts` line 1696 sets `const buyerScore = standing.score` and passes `counterpartyScore: buyerScore` at line 1917, so elevator settlement also drops `standing.priceMultiplier`'s compliance factor.
  - `regulatorComplianceFactor` is only referenced inside `buyer-standing.ts` (single accessor), so any path that re-derives the multiplier from `.score` loses it.
- **Exact fix**:
  - Change `spotQuoteForLot` to call `const standing = getBuyerStanding(state, buyerId)` and thread `standing.priceMultiplier` into the pricing helper instead of `getReputationScore`.
  - Change `settledLotPriceCents` (`market-sale-paths.ts`) to accept a precomputed `priceMultiplier` (or add a `counterpartyMultiplier` input) and stop re-applying `reputationPriceMultiplier` to a raw score.
  - In `logistics.ts`, pass `standing.priceMultiplier` rather than `standing.score` to the pricing call.

### F5 — Low — refusal is not strictly before internal pricing

- **Observed/source**: `sell_spot` computes `quote = marketPrice(...)` before the ranked-destination `buyerStandingBlock` (line 321), and calls `getBuyerStanding(state, deliveryDest)` (line 320) — which always computes `priceMultiplier` via `reputationPriceMultiplier` — one line before the block. `send_to_processing` calls `getBuyerStanding` (line 1890) before `buyerStandingBlock` (line 1891). No refusal payload contains a price/quote, so no value leaks (`runtime-probed`).
- **Exact fix**: prefer a cheap `buyerStandingBlock`-equivalent check (list/band only) before the quote and `getBuyerStanding` multiplier computation on the ranked-destination and processor branches; or add a `blacklistedOnly` mode to `getBuyerStanding` that short-circuits the multiplier calculation. This is an ordering/defence-in-depth fix, not a value leak.

### F6 — Low — `cull_livestock` has no counterparty standing at all

- **Observed** (`runtime-probed`): `cull_livestock` settles with `defaultCullPriceCentsPerHead` and never reads `livestock_buyer`. If culls are intentionally counterparty-free, the tool description should say so; otherwise add the same `buyerStandingBlock(state, 'livestock_buyer')` guard as F2.
- **Exact fix**: decide the intended semantics; either add the guard in `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (before `removeHead`, line 1070) or state in its description that economic culls are not a priced counterparty sale.

## Non-findings (verified)

- Fractional head is rejected on every tested outlet (`manage_livestock action=sell`, `cull_livestock`, `process_livestock`, `send_to_processing`); direct `removeHeadAndValue` throws `RangeError`. [runtime-probed]
- Accepted deliveries conserve value exactly (`valueRemoved + remaining === starting`) and keep the ledger balanced. [runtime-probed]
- Rejected calls leave the state hash and invariants unchanged; the session recovers and the 3-strike lock clears next phase. [runtime-probed]
- `getBuyerStanding` is neutral at score 50 (`priceMultiplier: 1`) and applies the 0.25 compliance weight when regulator score changes. [runtime-probed]
- `BUYER_SUSPENDED` and `VALIDATION_ERROR` are registered codes mapped to status `rejected`, not `HARNESS_ERROR`. [source-verified]

## Suggested regression tests

1. `sell_product` returns `BUYER_SUSPENDED` for a listed or band-blacklisted processor, including the `channel: 'processor'` pickup variant.
2. `manage_livestock action=sell` and `cull_livestock` return `BUYER_SUSPENDED` when `livestock_buyer` is blacklisted, with the herd/cash/ledger unchanged.
3. `get_spot_quote` returns `BUYER_SUSPENDED` for a blacklisted buyer instead of a quote.
4. `spotQuoteForLot` equals the settled `sell_spot` price for a non-neutral regulator score (`getBuyerStanding().priceMultiplier` applied).
5. Fractional `head`/`headCount` on every live-head and processing outlet returns `VALIDATION_ERROR` with no state change.
6. `removeHeadAndValue` conserves `valueRemoved + remaining === starting` for odd `valueCents`/`head` combinations.

## Implementation status

Re-implemented and verified 2026-12-31 against the current `src/` tree. Every ranked finding is implemented and covered by a regression test.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 — `sell_product` blacklisted processor | High | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (resolves processor/elevator buyer key and calls `buyerStandingBlock` before lot/inventory work); `src/farmbench/tools/registry/markets.ts#sell_product` (wrapper calls `buyerStandingBlock` before residue/book-value work) | `tests/unit/partial-delivery-blacklist.test.ts` → `sell_product refuses a listed or band-blacklisted processor`, `sell_product refuses a blacklisted elevator` |
| F2 — live-head sale/cull/auction/processor | High | **Implemented and verified** | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`; `src/farmbench/tools/registry/animal-care.ts#cull_livestock`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (auction + processor_delivery); `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (blacklist matches pre-resolution key aliases, e.g. `processor:<id>`) | `manage_livestock action=sell refuses a blacklisted livestock buyer`, `live-head auction and processor delivery refuse a blacklisted buyer`, `blacklist refusal leaves the state unchanged and invariants clean` |
| F3 — `get_spot_quote` quotes blacklisted buyer | Medium | **Implemented and verified** | `src/farmbench/tools/registry/quotes.ts#getSpotQuote` (resolves buyer and calls `buyerStandingBlock` before `spotQuoteForLot`) | `get_spot_quote refuses a blacklisted buyer instead of quoting` |
| F4 — `spotQuoteForLot`/logistics bypass `getBuyerStanding` | Medium | **Implemented and verified** | `src/farmbench/engine/markets.ts#spotQuoteForLot` (uses `getBuyerStanding(...).priceMultiplier`, threads `counterpartyPriceMultiplier`, and passes `traceable: traceabilityComplete(lot)` for settlement parity); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`counterpartyPriceMultiplier` input); `src/farmbench/tools/registry/logistics.ts` (`counterpartyPriceMultiplier: standing.priceMultiplier`) | `spotQuoteForLot applies the single standing accessor multiplier`, `spotQuoteForLot and sell_spot agree at a low regulator score` |
| F5 — refusal ordering | Low | **Implemented and verified** | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (destination buyer block now runs before `marketPrice`/`getBuyerStanding`); `src/farmbench/tools/registry/markets.ts#send_to_processing` (block before `getBuyerStanding`) | blacklist rejection payloads contain no quote; same tests above |
| F6 — `cull_livestock` counterparty standing | Low | **Implemented and verified** | `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (guards `buyerStandingBlock(state, 'livestock_buyer')` after head validation, before `removeHead`) | `cull_livestock refuses a blacklisted livestock buyer` |

### Intentional behavior changes

- `sell_product` without `channel: processor` settles against the `elevator` standing key (matching the counterparty it records); processor pickup settles against the processor key. A processor blacklist blocks only processor-channel sales; an elevator blacklist blocks default product sales.
- `spotQuoteForLot` now applies the untraceable-lot discount that `sell_spot` applies, so quote and settlement agree for untraceable lots.
- `getBuyerStanding` treats a `blacklistedBuyers` entry written under `processor:<id>` as covering that processor even before a composite reputation record exists.

### Known unrelated failures observed while regression-testing

- `tests/unit/v6-markets-storage.test.ts`: 6 failures, all `INVARIANT_VIOLATION` from the clock invariant (`state clock tick/day/phase dimensions disagree`) because those tests patch `clock.phase` without advancing ticks. Unrelated to this report's scope.
- `tests/unit/sales-readiness-buyer-reputation.test.ts`: 1 failure (`F1/F2 trusted spot premium...`) because the top ranked destination for the test state is `coop_contract` (neutral standing), not the trusted `elevator`. Unrelated to this report's changes.
