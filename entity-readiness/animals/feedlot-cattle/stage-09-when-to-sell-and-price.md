# Stage 9 — When to sell, and price by quality

**Stage verdict: Partially functional.** Weight × 62% dressing × 210¢/lb is a live, receivable-settled payout with welfare/transport adjustment and a single authoritative sale gate; however there is no grade-based price differentiation and no effective market-readiness weight gate.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `send_to_processing` payout `weightLb × 0.62 × priceFor('graded-carcass')` | source-verified | `src/farmbench/tools/registry/markets.ts:1070-1079` | — |
| `sell_product` settles catalog lot at 210¢/lb × grade multiplier | source-verified | `registry-livestock-sales.ts:396-430`, `:431-441`, sale posting later in handler | — |
| `livestockSaleGate` + `cullClassForHerd` gate shipment | source-verified (partial) | gate live `livestock-sale-gate.ts:236`; `cullClassForHerd` advisory `livestock-cohorts.ts:1256` used only in observation/registry-livestock `:1337` | FL-07 |
| Lower grade / active withdrawal reduces or blocks price | source-verified (partial) | withdrawal blocks `livestock-sale-gate.ts:292-310`; grade never lower (FL-02) | FL-02 |
| Every outlet applies same settled truth | source-verified | gate called in `markets.ts:991`, `animal-care.ts:840`, `registry-livestock-sales.ts:221`, `registry-livestock-depth.ts:462` | — |
| Price by graded lb, not flat 210¢ | source-verified (fail) | no grade writer; `grade:'A'`, multiplier 1 | FL-02 |
| Market-readiness weight gate | source-verified (no-op) | `processorWeightBounds` falls back to current weight `livestock-processing.ts:158-182`; feedlot catalog lacks `weight_kg`, so min=max=current → acceptance always passes | FL-07 |

## Full trace

- **Public tool / exact schema.** `send_to_processing {species, headCount, pickupDay}` (`markets.ts:930`), `sell_product {product, qty, inventoryLotId}` (`markets.ts:540`), `manage_livestock action:sell`. Schemas generated fallback with those keys.
- **Registration / availability.** Single each; `LIVESTOCK_ONLY_TOOLS` gating `markets.ts`/`registry.ts:485-495`; `buyerStandingBlock` at `markets.ts:938`.
- **Dispatcher path.** Standard; caller `price`/`priceCents`/`avgWeightKg`/`minWeightKg` rejected or reported ignored (`markets.ts:1096-1108`).
- **Handler.** `send_to_processing`: buyer-standing gate `:938`, head int `:948`, pickup day `:955-972`, herd lookup `:973-990`, `livestockSaleGate` `:991`, processor slot plan `:1024-1055`, catalog price `:1057-1095`, `processorDeliveryAcceptance` `:1111-1119`, `processorTransportSettlement` `:1135-1153`, `removeHeadAndValue` `:1170-1176`, receivable posting `:1189-1205`, scheduled item `:1177-1188`.
- **Engine mutation.** Head removed, book value reduced, `receivables` debit/`livestock_sales` credit, usage counter increment. `settleDueProcessing` (`market-system.ts:764`) later debits cash/credits receivables.
- **Scheduler / Night caller.** `createMarketSystem` calls `settleDueProcessing` (`market-system.ts:255`); `createLivestockSystem` handles pickup misses (`livestock.ts:599-655`) and adjusts processor reputation.
- **Persisted state + invariants.** `scheduled[]`, `ledger`, `finance.cashCents`, `extendedSystems.processorDeliveryUsage`, `herd.head/valueCents`. Invariants guard non-negative cash and balanced ledger (`invariants.ts:698`).
- **Observation / alert.** `get_herd_status` cull class; observation `culls` slice (`observe-views.ts:576-590`); pickup due/deadline notices; `PROCESSOR_PICKUP_MISSED` notice (`livestock.ts:638-648`).
- **Ledger / NAV.** Receivable posted once at send, collected once at due day; `receivables` scored at par (`scoring.ts:488,665`); `capital_gains`/`livestock_sales` accounts reconcile through scoring checks.
- **Exact symbols.** `send_to_processing` `tools/registry/markets.ts:930` price `:1075`; `processorDeliveryAcceptance` `engine/livestock-processing.ts:623`; `processorWeightBounds` `:158`; `processorTransportSettlement` `:683`; `livestockSaleGate` `engine/livestock-sale-gate.ts:236`; `settleDueProcessing` `engine/market-system.ts:764`; `cullClassForHerd` `engine/livestock-cohorts.ts:1256`.
- **Evidence class:** source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Two sale outlets plus care action, no duplicates. |
| Reachable | Pass | Gate prerequisites and enabling tools disclosed. |
| Executed | Pass | Receivable and pickup scheduling executed in source. |
| Effective | Partial | Cash/NAV from weight; grade price and readiness gate missing (FL-02, FL-07). |
| Observable & recoverable | Pass | `DELIVERY_REJECTED`, `NO_DELIVERY_SLOT`, gate codes, pickup notices. |
| Settled & durable | Pass | One receivable posting, one cash collection, survives ticks. |
| Repeatable & economical | Partial | Repeatable; economics not probed and grade-differentiated revenue unavailable. |
