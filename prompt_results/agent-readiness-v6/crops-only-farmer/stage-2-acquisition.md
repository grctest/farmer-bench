# Stage 2 — Acquisition

**Scope:** `order_input` for seed/fertilizer/lime/crop protection, `get_input_market`,
supplier shocks, bulk rules, deposits and `pendingInputs`; catalog pricing, delivery dates,
inventory units, and that planting cannot silently consume undelivered seed.

**Frame:** `realism_v1`, `standard`, 365 days, 40-ac opening; no probe.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Input quote board | `get_input_market` | `marketsToolEntries` order 74, phase `*`, domain `markets` | inline | reads `state.market`, suppliers, `activeSupplyShocks` | read-only | no mutation | products, stock, ETA, standing, bulk tiers, shock rationing, macro terms | none | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `inputMarketQuote` | source-verified |
| Place input order | `order_input` (`product`/`item`, `quantity`/`qty`, `supplier`, `deliveryDay`, seed-lot fields) | `inputsToolEntries` order 51, phase `M/A/E`, domain `inputs`; `inputActionSchema` | `inputsToolEntries` inline | `placeInputOrder` creates an `input_delivery` in `state.scheduled` and debits prepaid/credits cash | `deliverDueInputOrders` on morning tick (`input-market.ts`) | delivery record `{id, kind,input_delivery, dueDay, dueYearIndex, etaTick, productId, quantity, unit, amountCents, inventoryLotId}`; delivery asserts unique lot id and adds inventory | notice on rationing/ETA change; `get_input_market` discloses shock | debit `prepaid_expenses`, credit `cash` at order; delivery debit `inventory` / credit `prepaid_expenses` | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders` | source-verified |
| Catalog pricing / shock | quote fields in `get_input_market` | same | `inputMarketQuote` | reads catalog product `base_price` and supplier policies, applies active shock | — | no mutation | `discountCents`, `activeShocks`, quoted ETA | none | `src/farmbench/engine/input-market.ts` | source-verified |
| Seed delivery gate | `plant_field` with `seed_units` | `fieldWorkToolEntries`, phase `*` | `createPlantingWorkOrder` | `requireSeedInventoryForPlantOrder` refuses before booking when lots lack seed | scheduler consumes on first bind only | inventory lot quantity decremented once; `inputMarketSeedConsumption.workOrderIds` high-water | notice `SEED_INVENTORY_SHORTFALL` with `enablingTool: 'order_input'` | seed expense posted when bound; inventory credit | `registry-work-order-planting.ts#createPlantingWorkOrder`; `input-market.ts#requireSeedInventoryForPlantOrder`, `#consumeSeedInventoryForPlantOrder`; `scheduler/index.ts` ~1470-1530 | source-verified |
| Pending deliveries | `get_observation` | `observeToolEntries` order 0, phase `*` | `buildObservation` | reads `state.scheduled.filter(input_delivery)` | — | read-only | `pendingInputs` array | none | `src/farmbench/engine/observe.ts:467` | source-verified |

## Trace

1. **Exposed.** `order_input` has one registry entry (order 51, phase `M/A/E`) with a closed
   schema: `product`/`item`, `product_id`, `quantity`/`qty`, supplier, delivery day, variety,
   seed-lot fields, refuge attestations. `get_input_market` is one entry (order 74, phase
   `*`). Neither has an availability predicate beyond `isAgentAdmitted`.
2. **Reachable.** Input orders need only catalog product/supplier ids and positive whole
   quantity. Seeds cannot be ordered before the product exists in the catalog; non-seed
   varieties are refused with `VALIDATION_ERROR`. `order_input` is not cash-gated at order
   time (prepaid); the delivery posts inventory against prepaid.
3. **Executed.** `placeInputOrder` validates integer quantity, supplier-category match,
   refuge policy and stock, builds one `input_delivery` scheduled item with `etaTick`, and
   `deliverDueInputOrders` (morning-only) moves it into inventory. `order_input` also handles
   supplier stock rationing (`supplierStockUnits`) and shock ETA adjustments (notices).
4. **Effective.** Catalog prices (not caller prices) determine `amountCents`; unit is the
   catalog unit; inventory quantities are whole (validated integer). Seed is not delivered
   until the scheduled morning tick; `plant_field` refuses `requireSeedInventoryForPlantOrder`
   when the store lacks the seed (`INSUFFICIENT_INVENTORY`, `enablingTool: 'order_input'`).
   Proposed planting orders therefore cannot silently consume undelivered seed; seed is
   consumed only once on first scheduler bind (CRO-04 verified).
5. **Observable and recoverable.** Rejections are specific: `UNKNOWN_ID` (product/supplier/
   variety), `VALIDATION_ERROR` (quantity/refuge), `STOCK_OUT` (variety availability),
   `INSUFFICIENT_FUNDS` (trait licence). `get_input_market` exposes stocked quantities, ETAs
   and active shocks; `get_observation.pendingInputs` shows in-flight deliveries.
6. **Settled and durable.** Order posts `prepaid_expenses`/`cash` once; delivery posts
   `inventory`/`prepaid_expenses` once; scheduled item is removed; an already-existing
   `inventoryLotId` throws as a data fault rather than double-minting.
7. **Repeatable.** A second season repeats the same flow; `get_input_market` publishes
   current-shock rationing and ETA so the agent can re-plan.

**Defects visible:** none specific to this stage beyond CRO-08 (`sell_grain` hint appears in
harvest not acquisition). Note the quote board has a documented limitation: a caller product
filter is echoed in `ignoredArgs` rather than applied — a Low friction point, not a settlement
defect.

**Stage verdict:** exposed, reachable, executed, effective, observable; delivery/pending-input
plumbing passes source review. Evidence: `source-verified`; no runtime probe.
