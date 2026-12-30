# Delivery path: spot quote (`get_spot_quote`)

## Path

- Tool: `src/farmbench/tools/registry/quotes.ts#getSpotQuote` (line 107).
- Engine reader: `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 860).
- Pricing helper: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (around line 796).

## Relevant docs

- `lat.md/community-welfare.md#Counterparty reputation` — standing, blacklist and neutral compliance weight.
- `lat.md/tool-domains.md#Registry groups` — read-only quote tools project existing engine helpers and never create a second price authority.
- `lat.md/tools.md#Tool contracts and perception` — quote tools project existing engine helpers.

## Runtime probe (seed 1)

A corn lot `L-CORN-PROBE` (`quantity: 1000`, `unit: 'bu'`, `valueCents: 450000`) was added to the probe state.

| Scenario | Call | Result |
|---|---|---|
| Blacklisted elevator (list) | `get_spot_quote { lotId: 'L-CORN-PROBE' }` with `blacklistedBuyers: ['elevator']` | `ok: true`, `code: 'OK'`, `priceCentsPerUnit: 450`, `buyerId: 'elevator'` |
| Blacklisted elevator, named | `get_spot_quote { lotId: 'L-CORN-PROBE', buyerId: 'elevator' }` | `ok: true`, `code: 'OK'`, same quote |
| Same state, direct block | `buyerStandingBlock(state, 'elevator')` | `{ code: 'BUYER_SUSPENDED', enablingTool: 'appeal_contract_default' }` |
| Low regulator compliance (score 0) | `get_spot_quote` | `priceCentsPerUnit: 450` while `getBuyerStanding('elevator').priceMultiplier === 0.9875` |
| Neutral regulator | `sell_spot` settled price | 460 cents/bu (compliance 1) |
| Low regulator | `sell_spot` settled price | 454 cents/bu (compliance 0.9875 applied) |

## Code reference

- [source-verified] `getSpotQuote` first resolves the lot and checks `bushelOnlyLotBlock`, then calls `spotQuoteForLot` and returns `{ code: 'OK', data: { ...quote, enablingTool: 'sell_spot' } }`. It never calls `buyerStandingBlock`.
- [source-verified] `spotQuoteForLot` computes `const counterpartyScore = getReputationScore(state, buyerId)` (line 883) and passes it to `settledLotPriceCents`, which applies `reputationPriceMultiplier(input.counterpartyScore)` (`market-sale-paths.ts:801`).
- [source-verified] `getBuyerStanding` (the single accessor) applies both the delivery-standing blend and `regulatorComplianceFactor`; `spotQuoteForLot` applies neither.
- [runtime-probed] The quote therefore disagrees with the settled `sell_spot` price whenever `regulator.score !== 50` or a delivery-standing record exists, and it is returned even for a blacklisted buyer.

## Score effects

- Read-only tool: no state, cash or NAV change. [runtime-probed]
- But the returned quote can misrepresent the settlement price (compliance factor omitted) and is emitted for a buyer that `sell_spot` would reject. [runtime-probed]

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **FAIL** — a blacklisted buyer is quoted, and the quote bypasses the single standing accessor. See findings F3 and F4 in [findings-and-fixes.md](findings-and-fixes.md).