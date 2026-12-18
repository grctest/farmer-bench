# Stage 3 — Inputs and planting

**Status: Partially functional.** Seed ordering/delivery, planting work-order creation and
activation, companion-cover planting and amendment application are all wired end to end. Three
defects matter: `order_input` does not read the advertised `product_id`/`productId` (F22-07);
paid amendments do not reach a zoned crop (F22-04); and `plant_intercrop` ignores the catalog
`interseed_allowed` flag and planting window (F22-18).

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, 2 zones on F-001);
opening `buildStartingState` (F-001 40 ac, $100,000 cash, planter + tractors/sprayer in fleet);
horizon 365 days / 1,460 ticks. Evidence: **source-verified** only.

## Persona path

Order corn seed and cover/amendment inputs, wait for next-morning delivery, plant the cash crop
(whole-field, fanned out to zones), plant a companion cover, and apply compost/biochar/mycorrhizal
inoculant/seed treatment. `plant_field` requires seed in inventory; the companion cover and
amendments are charged directly from cash.

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Seed/input order | `order_input`; handler reads `product`/`item`, `quantity`/`qty`, optional supplier/variety/seed-lot, `deliveryDay` | `inputsToolEntries` order 51, `inputs`, phase `M/A/E`, no gate | Inline invoke → `placeInputOrder` | Debits `prepaid_expenses`, credits `cash`; schedules `input_delivery`; delivery at Morning tick debits `inventory`, credits `prepaid_expenses`, mints lot | `deliverDueInputOrders` on Morning tick | `ScheduledItemState{dueDay,dueYearIndex,inventoryLotId,amount,quantity}`; seed lot minted; ETA `dueYearIndex*1460+(dueDay-1)*4` | `dueDay`/`etaTick`/cost in response; `pendingInputs` in observation | Cash at order; inventory at delivery | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`, `#inputDeliveryEtaTick` | source-verified |
| Cash-crop planting | `plant_field`; required `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`; optional machine/operator/variety/depth/population/zone scope | `fieldWorkToolEntries` order 11, phase `*`; perennial/herbicide checks then `createPlantingWorkOrder` | `createPlantingWorkOrder` → `createZonedPlantingWorkOrder` on F-001 | Creates `plant` work order with `plant_crop` effect; `requireRunnable` binds resources; seed consumed once; zone stands created at D/E commit | Scheduler advances; zone commits plant each zone | Work order + `effectData`; seed-consumption stamp; zone `cropStand` | Proposed orders → alerts naming `activate_work_order`; refusals name `order_input`, `get_zone_detail` etc. | Seed expense debited `seed`, credited `cash`/`inventory` | `field-work.ts#fieldWorkToolEntries` (order 11); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`; `input-market.ts#requireSeedInventoryForPlantOrder` | source-verified |
| Companion cover | `plant_intercrop`; `fieldId`/`field_id`, `companionId`/`companion_id` | `intercroppingToolEntries` order 151, `M/A/E`, no gate | Inline invoke → `plantIntercrop` | Charges `seed`/`cash`; writes `field.intercrop{companionId,plantedYearIndex,plantedDay,grazing:[]}`; adds `profile.forageKgHa` | None (no work order) | `IntercropState`; invariant bounds id/day/grazing records | `get_intercrop_status`; standing alerts | Seed cost posted | `src/farmbench/engine/intercropping.ts#plantIntercrop` (line 157); `intercroppingToolEntries` (order 151) | source-verified |
| Amendment application | `apply_soil_amendment`; `fieldId`, `amendmentId`; echoes unmodelled soil/weather args | `soilAmendmentToolEntries` order 24.95, `M/A/E`, no gate | Inline invoke → `applySoilAmendment` | Charges `fertilizer`/`cash` (or consumes acre inventory); appends `AmendmentRecord` with authored `durationDays`, capped `untilDay`, `untilYearIndex` | Agronomy reads record each tick (`amendmentNitrogenCreditPerTick`, `amendmentUptakeFactor`, `amendmentWaterFactor`) | `FieldState.amendments`; cap 6/field; invariant bounds id/days/`untilDay <= 730` | `get_amendment_status` returns records/factors; expiry + over-application alerts | Fertilizer expense posted; no NAV asset | `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`, `#AMENDMENT_PROFILES`, `#MAX_AMENDMENTS_PER_FIELD`; `soilAmendmentToolEntries` (order 24.95) | source-verified |

## Gate-by-gate assessment

**Exposed.** All four registered once and provider-visible. `order_input` advertises `product`,
`product_id`, `productId`, `item`, `quantity`, `qty` via the fallback + handler-key union;
`plant_field` uses a hand-written schema with the required alternatives enforced by
`REQUIRED_TOOL_ARGS`; `plant_intercrop` publishes `companionId`/`companion_id`;
`apply_soil_amendment` publishes `amendmentId`/`amendment_id`.

**Reachable.** Opening cash is ample; supplier is the product default; delivery is one
`advance_one_day` away. `plant_field` refuses before seed delivery with `INSUFFICIENT_INVENTORY`
and `enablingTool: order_input` (not the advertised `NEEDS_INPUT_DELIVERY`, F22-17).
`plant_intercrop` needs only cash + field; `apply_soil_amendment` needs cash/inventory and a
non-flowering stage.

**Executed.** `order_input` → `placeInputOrder` validates positive safe-integer quantity,
supplier category, stock caps/shocks, cash, posts prepaid and schedules delivery; delivery is
idempotent (duplicate lot id is a `TypeError`). `plant_field` validates zone scope,
trafficability, cold seedbed, frost, population band, seed inventory, machine/operator binding.
`plantIntercrop` refuses unknown field/fish pond/standing companion/unknown profile/insufficient
cash. `applySoilAmendment` validates profile/price/stage window/six-record cap/same-day
idempotency/over-application count/cash.

**Effective.** Seed timing is real and cash-crop planting is effective (zone stands carry
valuation terms and rotation-derived seed quality). Companion cover writes the seam and forage,
and `intercropFactor` competition is consumed only by the whole-field quality path, never by zone
stands (F22-02/F22-04). Amendments are recorded and charged, but `amendmentUptakeFactor` and
`amendmentWaterFactor` are consumed only in `agronomy.ts` whole-field sampling (lines 1844/2015),
and `amendmentNitrogenCreditPerTick` writes `field.soil` (lines 1419–1430) while zone harvests
settle on `field.zoneSoils` — so on F-001 the persona's amendment spend is a pure cost (F22-04).
`plant_intercrop` checks only `isIntercropId`; it does not consult the catalog `interseed_allowed`
flag or the crop window (F22-18).

**Observable and recoverable.** `order_input`: `UNKNOWN_ID`, `INSUFFICIENT_FUNDS`, `STOCK_OUT`,
`PARTIAL_FILL` with ETA notice. `plant_field`: named crop/variety/occupancy/trafficability/frost/
inventory/pending-work failures. `plant_intercrop`: `UNKNOWN_FIELD`, `FIELD_UNAVAILABLE`,
`UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`. `apply_soil_amendment`:
`UNKNOWN_PRODUCT`, `OUT_OF_WINDOW`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (the last two carry
no enabling tool — minor friction). Recovery from an undelivered order is explicit via
`pendingInputs`.

**Settled and durable.** Seed is posted at order (prepaid) and expensed when the plant order binds;
inventory consumed once. Companion/amendment costs post directly; amendment records carry authored
duration and `untilYearIndex` across the year boundary (source-verified arithmetic only; no run).
No NAV asset is created by an amendment.

**Repeatable and economical.** `order_input` repeatable; `plant_intercrop` repeatable after
termination (the economic issue is stage 5). Amendment repeats on the same clock stamp are
idempotent; a third active record of one id books 900¢/ac waste. Because benefits do not reach the
zoned crop, amendment spend is economically dead on the opening field.

## Findings

- **F22-07 (Medium)** `order_input` does not read `product_id`/`productId`.
- **F22-04 (High)** Amendment effects never reach a zoned crop.
- **F22-02 (High)** Zoned advancement bypasses companion competition and the quality channels.
- **F22-17 (Low)** `NEEDS_INPUT_DELIVERY` advertised but never emitted; live code is
  `INSUFFICIENT_INVENTORY`.
- **F22-18 (Low)** `plant_intercrop` ignores `interseed_allowed` and the planting window.
