# Stage 3 — Ordering, quote, lead time and deposit

**Gate result:** Exposed ✓ (generic order tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-01, SEED-03).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/events-markets.md`, `lat.md/finance.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Supplier quote composes index/shock effects from source truth | `input-market.ts#supplierQuotedUnitPriceCents:191`, `#macroAdjustedUnitPriceCents:101` | source-verified | Effective ✓ (generic) |
| COD requirement and bulk discounts are live | `input-market.ts#supplierRequiresCashOnDelivery:216`, `#bulkDiscountCents:241` | source-verified | Effective ✓ (generic) |
| Seed deposit is 10% and charged inside the prepaid total | `input-market.ts#SEED_ORDER_DEPOSIT_PCT:293`, `#seedOrderDepositCents:296-300`, use at `:938` | source-verified | Effective ✓ (seed only) |
| `placeInputOrder` debits deposit once and schedules delivery | `input-market.ts#placeInputOrder:532`, `:600-680`, `:938` | source-verified | Executed ✓ (generic) |
| Lead time/ETA and catch-up delivery are live | `input-market.ts#inputDeliveryEtaTick:954`, `#deliverDueInputOrders:976` | source-verified | Executed ✓ (generic) |
| Stock caps, supplier standing and shocks constrain quantity | `input-market.ts#INPUT_STOCK_CAPS:256`, `#inputAvailability:158`, `#supplierConstrainedQuantity:168` | source-verified | Effective ✓ (generic) |
| Plug SKU with non-`seed` category receives zero deposit | `input-market.ts#isSeedProductId:453`, `#seedOrderDepositCents:296` | source-verified | **Effective ✗** (SEED-03) |
| No flower SKU reaches any pricing path | `catalog/data/products/`; `catalog/economics.ts#findSeedProduct:239` | source-verified | Reachable ✗ (SEED-01) |

## Full trace

- **Public tool / action + schema.** `order_input` (inputs domain) at `tools/registry/inputs.ts#inputsToolEntries`; generated closed schema merged by `tools/input-schema-fallbacks.ts:881`, validated at `runner/tool-validation.ts:39`, normalized at `tools/registry-types.ts:325`. No flower product id in schema/catalog.
- **Registration / availability predicate.** `tools/registry.ts:578,714`; `placeInputOrder:532` requires a resolvable `InputProduct` and supplier; no flower product.
- **Handler.** `placeInputOrder` applies `supplierQuotedUnitPriceCents:191`, `bulkDiscountCents:241`, stock caps (`:609-620`), supplier standing (`:622-626`) and shocks (`:653-660`), then posts deposit/cash (`:938`). No flower call.
- **Engine mutation.** Generic order writes `state.scheduled`/`finance.cashCents`/prepaid; no flower order.
- **Scheduler / Night caller.** `inputDeliveryEtaTick:954` sets ETA; `deliverDueInputOrders:976` completes on Morning ticks.
- **Persisted state and invariants.** `state.scheduled` rows with `inventoryLotId`; duplicate delivery throws (`:971-980`); `assertStateInvariants:102`.
- **Observation / alert.** `inputOrdersInTransitCents:1068` and `buildObservation:2280` show on-order cash for known SKUs; no flower rows.
- **Ledger / NAV settlement.** `postLedgerEntry:141` posts deposit/prepaid once; no flower posting.
- **Exact symbols.** `input-market.ts:101,158,168,191,216,241,256,293,296,532,609,938,954,976,1068`; `registry/inputs.ts`.

## Defects

SEED-03 (High): a plug SKU would bypass seed deposit/lot handling. SEED-01 (Critical): no flower SKU to order.
