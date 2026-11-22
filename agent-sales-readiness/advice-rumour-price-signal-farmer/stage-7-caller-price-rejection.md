# Stage 7 — Caller-price rejection

The agent may be tempted to pass the advice signal's price straight into a sale call. The sale handlers correctly refuse caller prices: `sell_spot` rejects `priceCents` and contract tools require engine-set prices, while settlement uses a graded, lot-carried value with a market-quote floor. This is verified working and is the strongest part of the audited loop. The remaining defect is at the schema boundary: the provider-facing fallback still lists `priceCents` for `sell_spot`, so an agent can be led into a predictable rejection.

## What works

- `sell_spot` explicitly rejects a caller price: if `input['priceCents'] !== undefined` it returns `INVALID_SALE` with reason "spot price is engine-controlled" (`src/farmbench/tools/registry/markets.ts:185-194`). [[lat.md/events-markets#Markets and prices]]
- The effective price is engine-derived: `counterpartySalePriceCents(state, COUNTERPARTY.elevator, crop)` supplies the quote with a catalog fallback (`:200-210`), and `settledLotPriceCents` combines the lot's settled value, quality index, grade and the graded market quote (`:437-473`). The same engine quote is reused as `askUnitCents` for friction (`:544-551`). [[lat.md/community-welfare#Counterparty reputation]]
- `settledLotPriceCents` documents and enforces the boundary: "Neither input can be set by a sale caller, so no caller mark enters this price"; settled values above 1× are only accepted with an explicit quality/settled-value factor, otherwise the graded market quote caps them (`src/farmbench/engine/market-sale-paths.ts:102-188`, especially `:153-186`). [[lat.md/enterprise-economics#Chains and sale paths]]
- Forward contract tools reject caller prices too: `sign_marketing_contract` returns a validation error when `price`/`priceCents` is supplied and requires a recognized engine-priced type (`src/farmbench/tools/registry/markets.ts:793-891`); `sell_forage` and `sell_product` ignore caller prices (`:945-1039`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **Schema/handler mismatch on `sell_spot`.** The tool has no hand-written `inputSchema` (`src/farmbench/tools/registry/markets.ts:158-166`), and `src/farmbench/tools/input-schema-fallbacks.json` key `sell_spot` includes `priceCents`, so the provider-facing schema invites an argument the handler rejects. [[lat.md/tool-domains#Schema fallbacks]]
- **No guidance about *why* a signal cannot set price.** The rejection data names the field and reason (`markets.ts:188-192`) but does not offer the agent the correct next action (e.g. "use `get_market_prices` for the quote and `sell_spot` with `lotId`/`quantity`"). The opportunity catalog does not advertise a sale path tied to a signal either (`src/farmbench/engine/profit-opportunities.ts:18-305,526`).
- **Negotiation exposes a caller price at session open.** `open_negotiation`'s fallback accepts `fairPriceCents`, and `seededReservationPriceCents` derives a hidden reservation from it (`src/farmbench/engine/negotiation.ts:92-120,173-222`). This is not a mint — the reservation is seeded and later caller overrides are ignored (`negotiation.ts:286-313`) — but it means the one sale-adjacent surface that *does* take a caller price is the one place an advice-driven number could enter, and it is not documented as an advice channel in [[lat.md/enterprise-economics#Options and negotiation]].

## How to fix

1. Remove price-like keys from the `sell_spot` fallback (`input-schema-fallbacks.json` / `TOOL_ARG_KEYS_BY_NAME`) or add a hand-written closed schema that excludes them, keeping the handler rejection as a second line of defence.
2. Enrich the `INVALID_SALE` rejection data with an `enablingTool: 'sell_spot'` and the accepted argument set (`lotId`, `crop`, `quantity`, `scheduleHaul`) so an agent recovers in one step.
3. If advice is ever allowed to influence timing, thread it through an explicit `signalRef` on a sale-decision tool that *reads* the stored signal — never through `priceCents` or `fairPriceCents` — and assert in a test that the resulting price still equals the engine quote plus settled-value logic.

## Evidence

Source-verified: `tools/registry/markets.ts:158-194,200-210,437-473,544-551,793-891,945-1039`; `market-sale-paths.ts:102-188`; `input-schema-fallbacks.json` key `sell_spot`; `negotiation.ts:92-120,173-222,286-313`; `profit-opportunities.ts:18-305,526`. Runtime dispatcher probe unavailable (environment EIO), see F-13.
