# Stage 8 — Products and quality grading

**Stage verdict: Partially functional.** Pork (75¢/lb), piglet (5000¢/head) and manure (2¢/kg) are catalog prices; `processorDeliveryAcceptance` enforces weight/welfare/slot gates with state-derived weight; `livestockSaleGate` is the single authority for withdrawal/quarantine/standstill/certificate; `transportWelfare` is applied through `processorTransportSettlement`. But an unweighed bought herd settles a zero-value carcass, and there is no swine-specific grade/cull class persisted on the animal or lot. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Pork 75¢/lb, piglet 5000¢/head, manure 2¢/kg | source-verified | `catalog/data/products/livestock.json:99-113,131-144,195-208` | pass |
| Sale gate admits only weight/health/withdrawal/traceability animals | source-verified | `livestock-sale-gate.ts#livestockSaleGate:236-337`; `livestock-processing.ts#processorDeliveryAcceptance:623-665` | pass for live gate |
| Grade/live weight persisted, not seller-supplied | source-verified | `markets.ts:1070-1071` (`herd.avgWeightKg ?? animalSpec.weight_kg ?? 0`; caller `avgWeightKg`/`weightKg` in `ignoredArgs:1104-1107`); `catalog/data/animals/animals.json` has no `weight_kg` | partial (**SW-04**) |
| Piglet cannot be passed as market pork | source-verified | `registry-livestock-sales.ts#speciesForLivestockProduct:84-112` (`pork`→swine, `weaned_piglet`/`piglet` distinct), `WEANED_LIVESTOCK_PRODUCTS:141-146` | pass |
| Processing yield / carcass grade consumed at settlement | source-verified | `markets.ts:1079-1081` (swine 74% dressing × `pork`), `livestock-processing.ts#processorTransportSettlement:683-714` | pass only if weight > 0 |
| `transportWelfare` applies to the haul | source-verified | `livestock-welfare.ts#transportWelfare:306`; `livestock-processing.ts:690-713` | pass |
| State-derived cull grade for a 900-day sow | source-verified | `cullClassForHerd:1242-1295` (no swine class, no age trigger) | **fail (SW-03)** |
| Unweighed herd yields zero payout | source-verified | `markets.ts:1070`, `processorWeightBounds:158-183` (fallback 0 → min=max=0), `payoutPerHead = 0 × 0.74 × price` | **fail (SW-04)** |

## Public tool / action and exact schema

- `sell_product` — livestock-only; `product` (pork/piglet/weaned_piglet/manure), `quantity`, `unit`, `herdId`, `lotId`, `channel`, `transportCondition`, `weight` (`registry-livestock-sales.ts` sale handler; `input-schema-fallbacks.json` `sell_product` keys). `PRODUCT_PRICE_ARGS:157-166` rejects all caller price marks.
- `send_to_processing` (`tools/registry/markets.ts:930-1150`) — `species`, `headCount`, `pickupDay`, caller `avgWeightKg`/`weightKg` ignored (`:1104-1107`).
- `manage_livestock action:collect` — `product`, `unit`, `inventoryLotId` (`livestock.ts:17`).
- `sell_cull` / `cullQuoteForHerd` uses `cullClassForHerd` (`observe-views.ts:577-590`, `registry-livestock.ts:1337`).

## Registration / availability predicate

`send_to_processing` and `sell_product` registered in markets domain (M/A/E); `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:493`), so a livestock domain is required; `manage_livestock` gated on herd existence.

## Handler

`send_to_processing` resolves herd by species + head, calls `livestockSaleGate`, checks processor slot capacity, derives `avgWeightKg` from state/catalog, calls `processorDeliveryAcceptance` + `processorTransportSettlement`, computes per-head payout (swine 74% × `pork` price), writes a scheduled processing receivable. `sellLivestockProduct` resolves species from the product and settles catalog price with state-derived grade/welfare multipliers.

## Engine mutation

`herd.head` and `herd.valueCents` write-down via `removeHeadAndValue` (`livestock-value.ts`), inventory lots and receivables, `finance.cashCents` at pickup, movement/certificate records, `state.scheduled`.

## Scheduler / Night caller

Scheduled processing receivables collected on the pickup day by the Night finance/lifecycle pass (`financial-lifecycle.ts#advanceFinancialLifecycles`, `finance-system.ts#createFinanceSystem`); `processorDeliverySlots` bounds daily head (`livestock-processing.ts:526`).

## Persisted state + invariants

`invariants.ts:807-812` unique lot/herd ids; `:854+` non-negative quantities/values; `invariants-livestock.ts:262-279` herd reserves; `livestock-sale-gate.ts` lot quarantine/assay gate (`:89-102`). No invariant asserts a positive sale weight or a persisted grade field.

## Observation / alert

`observe-views.ts#SalesCullObservation:1056-1110` publishes cull class + engine quote; `observe.ts:1109-1110` `culls` slice; processor slot/price info in `send_to_processing` result data.

## Ledger / NAV settlement

Pork/piglet sale posts `receivables` → `cash` on pickup (`markets.ts` scheduled receivable; `finance.md#Ledger`); `market-sale-paths.ts#qualityAdjustedPriceCents` applies state-derived grade; `scoring.ts:635, 877` counts receivables in NAV. With `avgWeightKg = 0` the pork receivable is zero (SW-04).

## Exact source symbols

`registry-livestock-sales.ts#speciesForLivestockProduct:84`, `#PRODUCT_PRICE_ARGS:157`, `#sellLivestockProduct:258`; `tools/registry/markets.ts#send_to_processing:930` (`:1070-1081,1095-1150`); `livestock-processing.ts#processorWeightBounds:158`, `#processorDeliveryAcceptance:623`, `#processorTransportSettlement:683`; `livestock-sale-gate.ts#livestockSaleGate:236`; `livestock-welfare.ts#transportWelfare:306`; `livestock-cohorts.ts#cullClassForHerd:1256`.

## Gaps

- **SW-04 (High)** — unweighed herd settles zero-value pork; the 140 kg / 75¢/lb endpoint requires an optional weigh session.
- **SW-03 (High)** — no swine cull grade/lifespan branch.
