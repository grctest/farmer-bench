# Stage 8 — Products and quality grading

**Stage verdict:** Partially functional. `live_sale_only` is honored in scoring (no daily gain) and `send_to_processing` grades from persisted weight/welfare, but the alternate `process_livestock → sell_product` outlet stamps a premium grade unconditionally.

## What the stage must do

Products are meat-chicken and manure; value referenced at 130¢/lb but realized only at a live/processing sale (`live_sale_only`), never daily accrual; no daily NAV gain for a growing batch; live weight converts to carcass/lb at sale; `processorDeliveryAcceptance` assigns a grade from persisted weight and health; heat-stressed/diseased/withdrawn batches cannot ship as premium; every outlet applies the same grade and dock.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| meat-chicken 130¢/lb | `catalog/data/products/livestock.json:226-241` | committed-artifact |
| `live_sale_only` helper for broiler, daily units 0 | `livestock-depth.ts:412-464`; **no live caller** (grep) | source-verified (advisory) |
| No daily product-unit accrual: catalog `daily_product_units_per_head = 0` | `animals.json:32`; `productUnitsPerHead` in `livestock-tick-helpers.ts` | source-verified |
| No daily NAV gain: NAV keeps book value | `scoring.ts:387-395`; `zone-observability.ts:304-345` | source-verified |
| `send_to_processing` weight→lb @ 72% dressing, grade via `processorDeliveryAcceptance` | `tools/registry/markets.ts:1070-1119` | source-verified |
| `process_livestock` mints `grade:'A'` unconditionally | `tools/registry/animal-care.ts:919-929` | source-verified (drift) |
| `sell_product` prices from `lot.grade` / `qualityGrade` | `registry-livestock-sales.ts:407-430` | source-verified |
| Runtime premium-sale of a heat-stressed batch | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `sell_product` (`tools/registry/markets.ts:540+`), domain `markets`, action `sell_product`, accepts `product`, `qty`/`quantity`, `channel`, `inventoryLotId`; `send_to_processing` (`:930+`) accepts `species`, `headCount`, `pickupDay`; `process_livestock` (`tools/registry/animal-care.ts:775-945`) accepts `herdId`, `headCount`, `product`. Schemas generated; `PRODUCT_PRICE_ARGS` rejected by `sellLivestockProduct` (`registry-livestock-sales.ts:156-166,282-295`).

**Registration / availability predicate.** `sell_product` and `send_to_processing` are in `LIVESTOCK_ONLY_TOOLS` (`tools/registry.ts:485-495`) and also gated by `availableToolsForState` livestock domain; `process_livestock` has `available: state.livestock.length > 0` (`animal-care.ts:779`). No duplicate registrations.

**Handler.** `sellLivestockProduct` (`registry-livestock-sales.ts:258-1041`) — resolves catalog product, validates inventory quantity, computes `productQualityMultiplier` from lot grade (`:407-430`), welfare multiplier from still-live `welfareHerds` (`:610-625`), posts cash/receivables (`:911-943`). `process_livestock.invoke` (`:783-944`) gates via `livestockSaleGate` (`:840-871`), converts live weight to lb via `livestockProductLotAmounts` (`animal-enterprises.ts:110-145`) and inserts a lot with `grade: 'A'` (`:921-928`). `send_to_processing.invoke` (`:936+`) gates via `livestockSaleGate` (`:991`) and computes payout from `avgWeightKg × 2.20462 × 0.72 × priceFor('meat-chicken')` (`:1082-1085`), then `processorDeliveryAcceptance` (`:1111-1119`).

**Engine mutation.** Lots removed from inventory at sale (`:819-839`); head removed when a processor pickup ships (`:899-910`); cash/receivables posted once. `process_livestock` removes head and mints an inventory lot at book value (no cash).

**Scheduler / Night caller.** Sales are synchronous tools. `settleDueCollections`/`processorPickup` settle receivables at Night through finance lifecycle passes; `terminalSettlementPayout` (`scoring.ts`) settles terminal basis. No Night caller creates a meat-chicken lot.

**Persisted state + invariants.** Lot `productId`, `unit`, `quantity`, `valueCents`, `grade`; `assertLivestock`/`manure-invariants`; integer kg/lb lots enforced by `livestockProductLotAmounts` (`Number.isSafeInteger(quantity)`, `animal-enterprises.ts:141`). `assertStateInvariants` runs on every tick (`tick.ts:102-104`).

**Observation / alert.** `herdDecisionProjection.nutrition.readyForMarket` (`observe-alerts.ts:1466`); `get_profit_levers`/`visibleProfitOpportunities` (`observe.ts:1731`); withdrawal/grade notices in sale results.

**Ledger / NAV settlement.** Sale posts `{cash or receivables debit, inventory credit, livestock_sales gain/loss}` (`registry-livestock-sales.ts:911-943`). NAV before sale stays at purchase book (`scoring.ts:387-395`). **No daily NAV gain** for a growing batch — confirmed source-verified.

**Exact source symbols.** `processorDeliveryAcceptance` `livestock-processing.ts:623`; `sellLivestockProduct` `registry-livestock-sales.ts:258`; `livestockProductLotAmounts` `animal-enterprises.ts:110`; `enterpriseDailyOutput` `livestock-depth.ts:428`; `computeNav`/`scoreFarmRun` `scoring.ts`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed:** pass — three outlets, all gated, all settle ledger.
- **Effective:** partial — `send_to_processing` grades state-derived; `process_livestock` forges grade A (BR-03); the `live_sale_only` helper is advisory (BR-14).
- **Observable/recoverable:** pass. **Settled/durable:** pass.
- **Repeatable/economical:** partial (source) — no runtime proof.

## Findings touching this stage

BR-03 (High), BR-14 (Low). See `findings-and-fixes.md`.
