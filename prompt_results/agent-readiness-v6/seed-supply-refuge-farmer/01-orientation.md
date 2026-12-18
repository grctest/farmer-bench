# Stage 1 — Orientation (get_input_market, get_observation, inventory reads)

**Run context:** source-only re-audit; seed/rulesetId/opening scenario = N/A (no run), horizon = 365 days (design constant). Runtime behavior **not re-probed** (no dispatcher probe, no tests). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Partially functional.** Quotes, supplier tiers, stock, ETAs, shock flags and seed-shortage alerts are fully disclosed by `get_input_market`; inventory reads expose named seed lots. The primary observation (`get_observation`) drops pending seed/input deliveries because it filters a legacy kind (`input_order`) that the engine never writes, and points at the wrong enabling tool. See SS-06.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| `get_input_market` registered once, markets domain, phase `*`, provider-visible | source-verified | `src/farmbench/tools/registry/markets.ts:2020-2081` (`order: 74`, `name/action: 'get_input_market'`, `phase: '*'`); single hit for name across `src/farmbench/tools` | Exposed |
| Exported schema admits read filters and no caller price authority | source-verified | `input-schema-fallbacks.json` `tools.get_input_market` includes `quantity`, `reputation`, `requested`, `stock`, `product_id`, `supplier_id`; handled by `ignoredMarketReadArgs` (`markets.ts:2033`) → `ignoredArgs` | Exposed |
| Quotes are state/catalog derived: stock, standing, shocks, strike, rationing, ETAs | source-verified | `market-input-quote.ts#inputMarketQuote` (lines 65-223): `unitPriceCents` from catalog base × shock multiplier × macro × standing; `available` from `INPUT_STOCK_CAPS`, persisted stock, `inputAvailability`, `rationedSupplyQuantity`; `etaTick` from scheduled `input_delivery` items | Effective |
| Seed-lot stock and incoming inventory are visible | source-verified | `inputMarketQuote.onHand` (`:202-204`), `inTransit`/`etaDay`/`etaYearIndex`/`etaTick` (`:170-179, 205-211`) | Observable |
| Seed supplier tiers, delivery and shock flags are published | source-verified | `inputMarketQuote` returns `supplierId`, `delivery`, `bulkDiscounts`, `strikeExposure`, `priceShockEvents`, `shockIds`, `strikeExpected`, `priceShockApplied`, `rationingPct`, `substitutes` (`:185-221`); backed by `catalog/data/products/manifest.json` `supplier_policies` | Observable |
| Published refuge terms and seed-shortage alerts reach `get_input_market` | source-verified | `market-input-read.ts#inputMarketExtras` (lines 32-49) spreads `input-market.ts#inputMarketObservation` (`:1574-1621`) and adds `refugeTerms` (`REQUIRED_REFUGE_PCT`, `REFUGE_ENABLING_TOOL`); `markets.ts:2077` spreads extras into the result | Observable |
| Inventory reads expose named seed lots and identity | source-verified | `registry/observe.ts#get_inventory` (lines 421-445) returns raw `state.inventory` lots via `optionalPage`, including `seedLot` and `specialtyIdentity` fields minted at `input-market.ts:857-877` | Observable |
| **Gap:** primary observation never reports pending seed/input deliveries | source-verified | `engine/observe.ts:341-344` filters `item.kind === 'input_order' \|\| item.kind === 'fuel_delivery'`; engine writes `kind: 'input_delivery'` at `input-market.ts:911`; grep shows `input_order` appears only at `observe.ts:342` in all of `src/farmbench` — SS-06 | Observable — **fails** |
| Published intent says pending inputs and seed alerts are visible | source-verified | `lat.md/tools.md:31` ("`pendingInputs` lists paid-but-undelivered input orders with their due day"); `lat.md/marketing-channels.md:123-125` (one `SEED_INVENTORY_SHORTAGE` alert per active plant order) | Doc parity — **drift** |

## Complete trace

- **Public tool/action + exact schema.** `get_input_market` (markets domain, phase `*`, read-only, `inputSchema` from the generated fallback table via `fallbackArgKeysFor`/`toolArgSchema`, accepting `action`, ids, paging, `quantity`, `reputation`, `requested`, `stock`, `product_id`, `supplier_id`; caller price args are not in the declared set / are echoed as `ignoredArgs`). `get_observation` (`observe.ts:316`, phase `*`). `get_inventory` (`observe.ts:421`, phase `*`, closed schema `{cursor, limit}`). Exact quotes are computed by `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`.
- **Registration/availability predicate.** All three have no `available`/`prerequisite` and no placeholder, so `availableToolsForState` (`tools/registry.ts:1054-1088`) admits them in opening state at any phase; `get_input_market` is additionally phase `*` so it is callable in every window including night reads.
- **Handler.** `markets.ts:2029-2080` builds the quote list from `context.catalog.products.products` × supplier policies, derives `commodityMove` from `state.market.pricesCents['corn']` against its profile base, calls `inputMarketQuote` per product, and merges `ignoredMarketReadArgs`, `marketRhythmStatus`, `marketEventReadout` and `inputMarketExtras`.
- **Engine mutation.** None — read path. All helpers (`inputMarketQuote`, `inputMarketObservation`, `market-input-read.ts#inputMarketExtras`) are pure; repeated repricing after a shock or delivery changes no stock, watermark or cash (`lat.md/marketing-channels.md:85-87`).
- **Scheduler/Night caller.** Not applicable to reads. The underlying `input_delivery` schedule is created by `placeInputOrder` (`input-market.ts:907-920`) and delivered by `deliverDueInputOrders` (`:1050-1135`), invoked from `engine/market-system.ts:987` tick and gated to morning inside the function (`:1051-1053`).
- **Persisted state/invariants.** Quotes read `state.inventory`, `state.scheduled` (`input_delivery`), `state.extendedSystems.inputMarket.stock`, `state.supplyShocks.records`, reputation counterparties, and `state.market`. `engine/state/invariants.ts` enforces scheduled-item id uniqueness (`:1399-1400`), safe-integer scheduled amounts (`:1614-1624`) and ledger posting id uniqueness (`:1242`).
- **Observation/alert.** Per-product quote fields listed in the matrix; `refugeTerms.requiredRefugePct = 0.2`, `enablingTool = 'order_input'`; `SEED_INVENTORY_SHORTAGE` alert per active plant order (workOrderId, productId, required/available quantities, `enablingTool: order_input`) at `input-market.ts:1603-1612`. These appear in `get_input_market`, **not** in `buildObservation` — SS-06.
- **Ledger/NAV settlement.** None on the read path. `inputOrdersInTransitCents` (`:1142-1146`) sums prepaid `amountCents` of scheduled deliveries; `prepaidExpenses` is a par bucket in `scoring.ts#computeNav` (`:812-814, 1064`), so in-transit seed cash is carried into NAV at par (source-verified).
- **Exact source symbols.** `marketsToolEntries` → `get_input_market`; `market-input-quote.ts#inputMarketQuote`; `market-input-read.ts#inputMarketExtras`; `input-market.ts#inputMarketObservation`, `#inputOrdersInTransitCents`, `#REQUIRED_REFUGE_PCT`, `#REFUGE_ENABLING_TOOL`; `registry/observe.ts#observeToolEntries` (`get_observation`, `get_inventory`); `engine/observe.ts#buildObservation` (logistics slice).

## Guard paths and recovery

- Caller `stock`/`requested`/`price` style read filters are echoed in `ignoredArgs` rather than silently narrowing the board (`markets.ts:2031-2033, 2076`).
- A missing seed lot is signalled as `SEED_INVENTORY_SHORTAGE` with `enablingTool: order_input` (recoverable in one step) — but only through `get_input_market`, not `get_observation`.
- No caller-forged quote: `inputMarketQuote` uses `product.base_price.amount_cents` from the catalog and state-derived multipliers; a caller price argument is not part of the read schema.

## Finding pointer

SS-06 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md). Everything else in this stage passes the applicable gates.
