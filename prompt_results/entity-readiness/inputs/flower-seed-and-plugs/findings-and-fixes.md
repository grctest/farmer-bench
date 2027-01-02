# Findings and fixes — flower seed and plugs

Re-derived from the current source on 2026-12-29. Every item below is **source-verified**
against the tree being audited; none is runtime-probed. Prior report IDs are not reused as
current findings. The audit did not modify `src/`, tests, catalogs, config, or `lat.md/`.

Severity scale: **Critical** = core-loop blocker / state corruption / harness crash / money
mint; **High** = advertised capability dead, materially misleading, economically exploitable
or major compliance gap; **Medium** = partial mechanic, hidden state or material agent
friction; **Low** = localized schema/document/helper drift.

---

## FLW-01 — Critical — Plug SKUs are purchasable but cannot be planted

**Reality.** `plug-cut_flowers` and `plug-sunflower_flowers` load as `category: "seed"`
products (`src/farmbench/catalog/data/products/seed.json`) and can be ordered through
`order_input` → `placeInputOrder` (which mints a lot for any `category === 'seed'`). But
`src/farmbench/engine/input-market.ts#seedProductIdForCrop(cropId)` returns only
`seed-${cropId}`, and `seedLotsForPlantOrder` / `resolveSeedInventory`
(`src/farmbench/tools/registry-work-order-planting.ts:478`) match only
`lot.productId === seed-${cropId}` (or `seed-${cropId}::<variety>`). A delivered plug lot
therefore never satisfies `requireSeedInventoryForPlantOrder`, and no API converts plug
cells to the seeds/ac planting rate. The plug SKU is an unbuyable-for-planting dead end.

**Exact fix.** Add a plug identity:
- `src/farmbench/engine/input-market.ts#seedProductIdForCrop` → return the ordered form
  based on the planter mode; add `plugProductIdForCrop(cropId) = plug-${cropId}`.
- `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder` (and
  `registry-work-order-planting.ts#resolveSeedInventory`) accept `plug-${cropId}` lots and
  convert cells via a catalog `seeds_per_unit`/`cells_per_tray` factor before comparing to
  `seedUnits`.
- `src/farmbench/engine/input-market.ts#placeInputOrder` / planting path accept the plug
  SKU only when the population band is satisfied.
- Add a `plantingForm: 'seed' | 'plug'` or `seeds_per_unit` to the plug rows in
  `src/farmbench/catalog/data/products/seed.json` and `InputProductSchema` in
  `src/farmbench/catalog/products.ts`.

**Regression scenarios.**
- Positive: order `plug-cut_flowers` cells for 1 ac (cells = ceil(45000 × 0.82) = 36,900),
  deliver, plant `cut_flowers` with the plug lot; the gate passes and the stand receives the
  population band.
- Negative: ordering a plug lot for a different acreage than needed returns
  `INSUFFICIENT_INVENTORY` with `enablingTool: order_input`; a `seed-cut_flowers` lot does
  not satisfy a plug-only plant order.

---

## FLW-02 — High — Flower population band never reaches the persisted stand on the default zoned path

**Reality.** `createPlantingWorkOrder` computes `flowerTargetPopulation` and
`targetPopulationPerAcre` in the whole-field branch
(`src/farmbench/tools/registry-work-order-planting.ts` lines 1097-1114, 1464) and
`src/farmbench/engine/crop-completion.ts#applyPlantCompletion` forwards it to
`createCropStand` (line 1135). But `createPlantingWorkOrder` branches to
`createZonedPlantingWorkOrder` whenever `field.zones` is non-empty (line 874), and the zoned
path never computes or passes `targetPopulationPerAcre` (lines 1884-2225).
`src/farmbench/engine/scenario.ts` attaches two zones to every opening field
unconditionally, so the default opening field always takes the zoned path and the flower
stand never gets a `targetPlantsPerAcre`. `createCropStand` only stamps
`emergedPlantsPerAcre` when `targetPlantsPerAcre` is supplied.

**Exact fix.**
- Extract the target computation into a helper in
  `src/farmbench/tools/registry-work-order-planting.ts` (shared by both paths) and call it
  in `createZonedPlantingWorkOrder`, adding `targetPopulationPerAcre` to the zoned
  `effectData`.
- Pass `targetPopulationPerAcre` from `effectData` through
  `src/farmbench/engine/crop-zone-commit.ts` (`plantZone` at line 1281, `replantZone` at
  1234) into `src/farmbench/engine/crop-zones.ts#plantZone`
  (`createCropStand` input at line 580).
- Add a regression test asserting `zone.cropStand.targetPlantsPerAcre` after a zoned
  `cut_flowers` plant.

**Regression scenarios.**
- Positive: planting `cut_flowers` on the default opening field yields
  `targetPlantsPerAcre = 45000` (band basis) on every planted zone.
- Negative: omitting `targetPopulationPerAcre` must not leave a flower stand with an
  undefined emergence baseline (assert in the invariant/test).

---

## FLW-03 — High — No cut-flower saved-seed / hybrid guard; `relicense_seed` clears any lot

**Reality.** `placeInputOrder` (`src/farmbench/engine/input-market.ts:820-831`) treats any
`category === 'seed'` product as eligible for `savedSeed: true` and applies
`SAVED_SEED_PRICE_SHARE = 0.3` (70% discount). `mintOrderedSeedLot` sets
`traitLicensed = !saved` for those lots, so at planting
(`registry-work-order-planting.ts:1218`) the crop is blocked with `LICENSE_REQUIRED` and
the agent is told to use `relicense_seed`. That tool (`env/inputs.ts:516-590`) accepts any
lot with a `seedLot` and `relicenseSeedLot` (`input-market.ts:528`) blindly sets
`traitLicensed: true` for a flat fine. A flower seed order therefore gets a 30% list price
plus one fee, with no hybrid/saved-seed concept.

**Exact fix.**
- Add `saved_seed_allowed` (boolean) to the seed rows in
  `src/farmbench/catalog/data/products/seed.json` and `InputProductSchema`
  (`src/farmbench/catalog/products.ts`); reject `savedSeed: true` in `order_input`
  (`src/farmbench/tools/registry/inputs.ts`) and `placeInputOrder` with a dedicated
  `SAVED_SEED_NOT_ELIGIBLE` code for flower SKUs.
- In `mintOrderedSeedLot`, leave `traitLicensed` undefined for non-trait saved seed so the
  licence gate never fires.
- Constrain `relicenseSeedLot`/`relicense_seed` to lots whose product is a trait SKU.

**Regression scenarios.**
- Positive: `order_input { productId: 'seed-cut_flowers', savedSeed: true }` is refused with
  `SAVED_SEED_NOT_ELIGIBLE`; a non-hybrid cover crop can still be saved.
- Negative: planting a saved flower lot cannot be unblocked through `relicense_seed`.

---

## FLW-04 — Critical — Plug SKUs are inconsistently outside the seed identity set

**Reality.** `src/farmbench/engine/input-market.ts#isSeedProductId` (lines 516-522) matches
only `seed-*`, `seed`, `*_seed`. But the plug products carry `category: "seed"` in
`src/farmbench/catalog/data/products/seed.json`. Consequences:
- `seedOrderDepositCents` (`category === 'seed'`) reports a deposit for plug orders.
- `cancelInputOrder` (`isSeedProductId(order.productId)`) treats the same plug order as
  non-seed and refunds 100% — the deposit is never forfeited.
- `src/farmbench/engine/diversified-enterprises.ts:338` uses `isSeedProductId` for sale
  refusal, so plug lots may follow the wrong branch.

**Exact fix.** Introduce a single predicate in
`src/farmbench/engine/input-market.ts` (`isSeedOrPlugProductId(productId)`) that includes
`plug-*`, and use it in `isSeedProductId`'s callers: `cancelInputOrder` (line 420),
`diversified-enterprises.ts:338`, and the cream/refusal gate. Validate it against the
catalog products rather than string prefixes where possible.

**Regression scenarios.**
- Positive: cancelling a pending `plug-cut_flowers` order forfeits the same deposit share
  reported at order time, matching `seed-cut_flowers`.
- Negative: a non-seed product (e.g. `fertilizer-n`) still refunds in full and gets 0
  deposit.

---

## FLW-05 — Critical — Explicit `seedLotId` bypasses crop identity on the zoned planting path

**Reality.** `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder` (line 1387)
returns the named lot by id with no crop check:
`if (request.seedLotId !== undefined) return lot.id === request.seedLotId;`
`resolveSeedInventory` (`src/farmbench/tools/registry-work-order-planting.ts:484`) does the
same. The whole-field path compensates with an explicit `productId` check (lines
1237-1251) and returns `VALIDATION_ERROR: seed lot is not … seed`. The zoned path
(`createZonedPlantingWorkOrder`) never runs that check, so an explicit `seedLotId` for
oilseed `sunflower` (`seed-sunflower`) can satisfy a `sunflower_flowers` or `cut_flowers`
plant order on the default field, silently consuming another crop's seed.

**Exact fix.**
- In `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder`, require a named lot to
  match `seedProductIdForCrop(request.cropId)` (or its `::variety` / plug form) before
  returning it.
- Mirror the whole-field check (`registry-work-order-planting.ts:1237-1251`) at the top of
  `createZonedPlantingWorkOrder` before `requireSeedInventoryForPlantOrder`.
- Reject with a specific `VALIDATION_ERROR` containing `seedLotId`, `productId` and the
  expected SKU.

**Regression scenarios.**
- Positive: a `seed-cut_flowers` lot can plant `cut_flowers` on both a zoned and a
  whole-field plant order.
- Negative: passing a `seed-sunflower` lot to `plant_field` with
  `cropId: 'sunflower_flowers'` (zoned) returns `VALIDATION_ERROR` and does not consume the
  lot.

---

## FLW-06 — Medium — Main Observation does not disclose in-transit seed or seed-shortage alerts

**Reality.** `src/farmbench/engine/observe.ts#buildObservation` (line 5509) constructs
`pendingInputs` from `kind === 'input_order' || kind === 'fuel_delivery'` (line 467), which
excludes seed deliveries (`input_delivery`). `inputOrdersInTransitCents` and
`seedShortageAlerts` exist only in `inputMarketObservation` via the `get_input_market`
read (`src/farmbench/tools/registry/market-input-read.ts`). The primary observation never
tells the agent an order is in transit or a plant order is short seed.

**Exact fix.**
- In `src/farmbench/engine/observe.ts#buildObservation` context (near line 467) and return
  object, add an `inputMarket` slice (or extend `pendingInputs`) from
  `inputMarketObservation(state)` and include `scheduledInputOrders`,
  `inputOrdersInTransitCents`, `seedShortageAlerts`, and a seed-inventory summary.
- Replace the `REFUGE_ENABLING_TOOL` use for seed shortage in
  `input-market.ts:inputMarketObservation` with a dedicated `SEED_ENABLING_TOOL`.

**Regression scenarios.**
- Positive: after `order_input` with `seed-cut_flowers`, the next `buildObservation`
  reports the in-transit order and its ETA; a short plant order reports
  `SEED_INVENTORY_SHORTAGE` with `enablingTool: order_input`.
- Negative: after delivery the observation clears the in-transit entry and the inventory
  summary shows the lot quantity/unit.

---

## FLW-07 — Medium — Plug SKUs publish no seeds/cells-per-unit mapping

**Reality.** Plug rows publish `base_price.unit = "cell"` and a notes string ("50-cell
tray") but no structured `seeds_per_unit` / `cells_per_tray` field. The population band in
`src/farmbench/catalog/seed-populations.ts` is in `seeds/ac`. Without a conversion, a
plant order cannot compare plug quantity to the band and cannot set `targetPopulationPerAcre`
from a plug lot.

**Exact fix.**
- Add `seeds_per_unit` (or `cells_per_unit` and `cells_per_tray`) to the plug rows and
  `InputProductSchema`.
- Add `seedPopulationFromSku(productId, quantity)` in `seed-populations.ts` and use it in
  `registry-work-order-planting.ts#createPlantingWorkOrder` and the zoned path.

**Regression scenarios.**
- Positive: a 50-cell tray order resolves to 50 established plants and the matching
  seeds/ac rate; one tray per acre is refused below the band floor.
- Negative: a plug SKU with a missing conversion is rejected with a config error rather
  than silently treated as seeds.

---

## FLW-09 — Medium — Invariants do not reconcile seed consumption or flower stand population

**Reality.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates
plant work-order `seedUnits`/`populationFactor` (around line 1099) but has no check that
`extendedSystems.inputMarketSeedConsumption.workOrderIds` corresponds to real work orders,
that inventory supports the consumed quantity, or that a flower stand has a persisted
`targetPlantsPerAcre`. `invariants-extra.ts` has no seed section.

**Exact fix.** Add a seed invariant in
`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (or
`invariants-extra.ts#assertForageState`-style `assertSeedState`): each consumed work-order
id exists; the consumed value never exceeds the lot's starting value; every flower stand
has `targetPlantsPerAcre` within the crop's band (when from a known planting).

**Regression scenarios.**
- Positive: a valid seed-inventory state with one consumed work order passes.
- Negative: a state with an unknown consumed work-order id or a negative seed quantity
  throws a `TypeError`.

---

## FLW-10 — Low — `order_input` has no idempotency key

**Reality.** `order_input` (`src/farmbench/tools/registry/inputs.ts`) mints a new `PO-…`
id and a second prepaid debit on a duplicate call; the `placeInputOrder` order id is based
on `ledger.postings.length + 1`.

**Exact fix.** Add optional `idempotencyKey` to the tool schema and
`placeInputOrder` options, persisting a map on `extendedSystems.inputMarket`. Return the
existing scheduled order on replay.

**Regression scenarios.**
- Positive: the same `idempotencyKey` twice returns the original `orderId`/`depositCents`
  and no second ledger post.
- Negative: a different key places a second order as today.

---

## FLW-11 — Info — Neutral supplier standing short-fills orders by 10%

**Reality.** `inputAvailability` (`input-market.ts:176`) scales by
`0.8 + 0.2 × (supplierScore/100)`. At the neutral default score this returns 90% of the
requested quantity, so a first order is capped to 90% (`PARTIAL_FILL`). The source comment
documents this as intended (`published 0.9 factor`), but it is material to an agent
targeting exactly the rate.

**Exact fix (if change desired).** Normalize `inputAvailability` to 1.0 at neutral standing
(e.g. `0.9 + 0.1 × score/100`), or publish the factor in the order response and docs.

**Regression scenarios.**
- Positive: order response `fulfilledQuantity`/`supplierStandingScore` explain the fill.
- Negative: repeated partial orders do not silently give an agent less seed than its band.

---

## FLW-12 — Low — `cropEconomicIndicators` omits supplier bulk discount

**Reality.** `src/farmbench/catalog/economics.ts#seedCostCentsPerAcre` uses list price only,
while `placeInputOrder` applies `bulk_discounts` (10% at ≥50 units). Planning margins are
pessimistic by up to 10% but valid.

**Exact fix.** Pass the catalog supplier bulk tier into `seedCostCentsPerAcre` (or expose
both list and bulk cost in `CropEconomicIndicators`).

---

## FLW-13 — Low — No flower seed-expense assertion in committed tests

**Reality.** `tests/unit/flowers.test.ts` covers catalog identity and population acceptance
(`tests/unit/catalog/products.test.ts` checks SKU prices); there is no test that orders a
flower seed SKU, delivers it, plants it, and asserts one `seed` ledger debit. This is a
**committed-artifact** observation.

**Exact fix.** Add a focused engine test under `tests/unit/` for the flower seed body.

---

## FLW-14 — Low — Trait-license message is reused for saved flower seed

**Reality.** The save-seed → planting path reuses `traitLicensed: false` with message
"saving patented trait seed is a licence breach" for flower seed that has no trait.

**Exact fix.** Raise the `LICENSE_REQUIRED` branch only for lots whose product carries a
trait flag (see FLW-03).

---

## FLW-15 — Low — Seed-shortage alert uses `REFUGE_ENABLING_TOOL`

**Reality.** `inputMarketObservation` (`input-market.ts:1613`) sets the seed-shortage
`enablingTool` to `REFUGE_ENABLING_TOOL` (the string equals `order_input` by coincidence).

**Exact fix.** Define `SEED_ENABLING_TOOL = 'order_input'` and use it for the seed
shortage; keep `REFUGE_ENABLING_TOOL` for refuge.

---

## FLW-08 — Low — Engine `varietiesForCrop`/`rankVarieties` expose no flower rows

**Reality.** `src/farmbench/engine/varieties.ts#varietiesForCrop` filters the engine
`VARIETIES` table, which has no flower rows, so it returns `[]` for both flower crops;
`rankVarieties` is likewise empty. Two catalog varieties per flower crop exist in
`src/farmbench/catalog/data/varieties/varieties.json` and `rankVarietiesCanonical`
merges them, so the canonical path is fine but the engine-only helper is misleading.

**Exact fix.** Add flower rows to `VARIETIES` or make `varietiesForCrop` read the catalog
bundle.

**Regression scenarios.**
- Positive: `varietiesForCrop('cut_flowers')` returns the two distinct flower varieties.
- Negative: an unknown crop still returns `[]`.

---

## FLW-16 — Low — Late-delivery ETA recovery waits for the next Morning tick

**Reality.** `deliverDueInputOrders` (`input-market.ts:1049`) only acts when
`state.clock.phase === 'morning'`; a skipped Morning leaves the order pending with its
original ETA until the next Morning, where it is caught up with a revised-ETA notice. This
is documented behavior, not corruption.

**Exact fix (if desired).** Run the catch-up on any tick boundary or document the
missed-Morning recovery path in the observation.

**Regression scenarios.**
- Positive: a skipped Morning is caught up next Morning with `INPUT_DELIVERY_LATE`.
- Negative: a non-morning tick does not change `state.scheduled`.

---

## FLW-17 — Info — Flower economics remain provisional (estimate/low)

**Reality.** Every flower provenance row is `estimate`/`low` (`cut_flowers.json`,
`sunflower_flowers.json`); `provenanceGaps` reports all 7 fields. No fixed-seed run was
executed. Conclusions about profitability must not be drawn from catalog arithmetic alone.

**Exact fix (out of audit scope).** Calibrate provenance from sources and re-run a
fixed-seed 365-day probe when authorized.

---

## Summary table

| ID | Severity | Area | Source symbol |
|---|---|---|---|
| FLW-01 | Critical | plug planting | `input-market.ts#seedProductIdForCrop`, `registry-work-order-planting.ts#resolveSeedInventory` |
| FLW-02 | High | zoned population | `registry-work-order-planting.ts#createZonedPlantingWorkOrder`, `crop-zone-commit.ts` |
| FLW-03 | High | saved seed | `input-market.ts#placeInputOrder`, `#mintOrderedSeedLot`, `#relicenseSeedLot` |
| FLW-04 | Critical | plug identity | `input-market.ts#isSeedProductId`, `#cancelInputOrder` |
| FLW-05 | Critical | cross-crop alias | `input-market.ts#seedLotsForPlantOrder`, `registry-work-order-planting.ts#createZonedPlantingWorkOrder` |
| FLW-06 | Medium | observation | `observe.ts#buildObservation`, `input-market.ts#inputMarketObservation` |
| FLW-07 | Medium | plug population | `seed-populations.ts`, `seed.json` |
| FLW-08 | Low | variety discovery | `engine/varieties.ts#varietiesForCrop` |
| FLW-09 | Medium | invariants | `invariants.ts#assertStateInvariants`, `invariants-extra.ts` |
| FLW-10 | Low | ordering | `inputs.ts` `order_input` |
| FLW-11 | Info | availability | `input-market.ts#inputAvailability` |
| FLW-12 | Low | economics | `economics.ts#seedCostCentsPerAcre` |
| FLW-13 | Low | tests | `tests/unit/` (missing) |
| FLW-14 | Low | saved seed message | `registry-work-order-planting.ts:1218` |
| FLW-15 | Low | alert constant | `input-market.ts:1613` |
| FLW-16 | Low | late delivery tick | `input-market.ts#deliverDueInputOrders` |
| FLW-17 | Info | calibration | `catalog/data/crops/*.json` |

No source, tests, catalogs, config or `lat.md/` files were modified during this audit.

---

## Implementation status (2027-01-01)

All findings from the 2026-12-29 audit were re-checked against the current tree and
implemented (or recorded as blocked where the fix requires out-of-scope calibration).
Regression coverage lives in
`tests/unit/entity-readiness/flower-seed-and-plugs.test.ts`.

| Finding | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| FLW-01 | Critical | **Implemented and verified** | `src/farmbench/engine/input-market.ts` (`seedProductMatchesCrop`, `plugProductIdForCrop`, `seedLotsForPlantOrder`, `seedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`, `requireSeedInventoryForPlantOrder`); `src/farmbench/tools/registry-work-order-planting.ts` (`resolveSeedInventory`); `src/farmbench/catalog/seed-populations.ts` (`PLUG_SEEDS_PER_CELL`, `seedUnitsForSku`) | Regression test "a plug lot satisfies the cut_flowers plant gate and books one seed debit" orders `plug-cut_flowers`, delivers and plants it (OK), consumes the lot once and posts one `seed` debit; short plug lot returns `INSUFFICIENT_INVENTORY` with `enablingTool: order_input`. |
| FLW-02 | High | **Implemented and verified** | `src/farmbench/tools/registry-work-order-planting.ts` (`flowerTargetPopulationForCrop`, `createZonedPlantingWorkOrder` effect-data target). Existing `crop-zone-commit.ts` → `crop-zones.ts#plantZone` forwarding now receives the value. | Same plug test: commits both zones via `applyZoneDECommit` and asserts `zone.cropStand.targetPlantsPerAcre === 45000` (inside the 30k–80k band). |
| FLW-03 | High | **Implemented and verified** | `src/farmbench/catalog/data/products/seed.json` (`saved_seed_allowed`, `trait_seed`); `src/farmbench/catalog/products.ts` (`InputProductSchema`); `src/farmbench/engine/input-market.ts` (`placeInputOrder` rejection `SAVED_SEED_NOT_ELIGIBLE`, `mintOrderedSeedLot` `traitSeed`); `src/farmbench/tools/registry/inputs.ts` (`relicense_seed` guard) | Tests: saved `seed-cut_flowers`/`plug-cut_flowers` refused with `SAVED_SEED_NOT_ELIGIBLE`, saved `seed-barley` accepted and plants without `LICENSE_REQUIRED`, `relicense_seed` rejects a lot with no trait requirement. |
| FLW-04 | Critical | **Implemented and verified** | `src/farmbench/engine/input-market.ts#isSeedProductId` now includes `plug-*` (covers `cancelInputOrder` and `diversified-enterprises.ts#byproductSaleGate`) | Test: cancelling a `plug-cut_flowers` order forfeits a non-zero deposit fee; `fertilizer-n` still refunds in full with zero fee. |
| FLW-05 | Critical | **Implemented and verified** | `src/farmbench/engine/input-market.ts#seedLotsForPlantOrder` (named-lot identity check); `src/farmbench/tools/registry-work-order-planting.ts` whole-field and zoned path explicit-lot identity check (`seedProductMatchesCrop`) | Test: `seed-sunflower` lot passed to a zoned `sunflower_flowers` plant returns `VALIDATION_ERROR` and leaves the lot untouched. |
| FLW-06 | Medium | **Implemented and verified** | `src/farmbench/engine/observe.ts` (`Observation.inputMarket` + `buildObservation` publishes `inputMarketObservation(state)`); `src/farmbench/engine/input-market.ts` (`SEED_ENABLING_TOOL`) | Test: after ordering `seed-cut_flowers`, `buildObservation` reports `scheduledInputOrders > 0` and `inputOrdersInTransitCents > 0`; a short active plant order emits `SEED_INVENTORY_SHORTAGE` with `enablingTool: order_input`. |
| FLW-07 | Medium | **Implemented and verified** | `src/farmbench/catalog/data/products/seed.json` (all `plug-*` rows carry `seeds_per_unit: 1`); `src/farmbench/catalog/products.ts`; `src/farmbench/catalog/seed-populations.ts` (`seedUnitsForSku`, `seedPopulationFromSku`) | Test: plug SKUs publish `seeds_per_unit === 1`; plug planting converts cells to seed-equivalent units through the same helper. |
| FLW-08 | Low | **Implemented and verified** | `src/farmbench/engine/varieties.ts` (`VARIETIES` flower rows) | Test: `varietiesForCrop` and `rankVarieties` return the two distinct varieties for both flower crops; unknown crop stays `[]`. |
| FLW-09 | Medium | **Implemented and verified** | `src/farmbench/engine/state/invariants.ts` (`assertSeedState` registered as `seed state` domain) | Test: unknown consumed work-order id throws `TypeError`; a clean state passes. |
| FLW-10 | Low | **Implemented and verified** | `src/farmbench/engine/input-market.ts` (`placeInputOrder` idempotency replay + seam persistence); `src/farmbench/engine/state/types.ts` (`inputMarket.idempotencyKeys`); `src/farmbench/tools/registry/inputs.ts` (`order_input` schema + wiring); `src/farmbench/tools/input-schema-fallbacks.ts` (`order_input` arg surface) | Test: same key twice returns the same order id and deposit, adds no scheduled row or ledger posting; dispatcher-boundary test accepts `idempotencyKey` through `invokeTool`. |
| FLW-11 | Info | **Already enforced / verified** | `inputAvailabilityFactor` already returns `min(1, 0.8 + 0.4 × standing)`, i.e. 1.0 at neutral 50/100 (comment and code agree). | Test: `inputAvailabilityFactor(0.5) === 1` and `inputAvailability(1000, 1000, 0.5) === 1000`. |
| FLW-12 | Low | **Implemented and verified** | `src/farmbench/catalog/economics.ts` (`seedCostBulkCentsPerAcre`, `CropEconomicIndicators.seedCostBulkCentsPerAcre`) | Test: corn list seed cost stays 10,120c and the bulk-tier cost is 9,108c. |
| FLW-13 | Low | **Implemented and verified** | `tests/unit/entity-readiness/flower-seed-and-plugs.test.ts` | The FLW-01 plug test asserts one `seed` ledger debit after ordering → delivering → planting. |
| FLW-14 | Low | **Implemented and verified** | `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` (non-trait saved seed has `traitLicensed` undefined) | Test: saved `seed-barley` lot has `traitLicensed === undefined` and plants without `LICENSE_REQUIRED`. |
| FLW-15 | Low | **Implemented and verified** | `src/farmbench/engine/input-market.ts` (`SEED_ENABLING_TOOL`, seed shortage alert uses it) | Test asserts `SEED_ENABLING_TOOL === 'order_input'` and the shortage alert carries it. |
| FLW-16 | Low | **Already documented behavior / verified** | No code change: `deliverDueInputOrders` is morning-only and catches up late deliveries with `INPUT_DELIVERY_LATE`. | Test: an afternoon tick leaves scheduled rows untouched; a skipped morning is caught up with the late notice. |
| FLW-17 | Info | **Blocked (out of audit scope)** | No code change. | Requires external agronomic provenance sources and a fixed-seed 365-day run to calibrate the flower catalog `estimate`/`low` rows; no network access or authorized 365-day probe budget in this environment. |

### Residual notes

- Catalog `tests/unit/catalog/products.test.ts` asserts a stale product-count constant (expects 68; the tree loads 83) and `tests/unit/engine/planting-establishment.test.ts` has pre-existing unrelated failures (saved-seed `germinationPct` rejection, `seedSource` field, frost/plate fixtures); none were introduced by this work.
- The committed flower provenance remains `estimate`/`low` (FLW-17); profitability should not be inferred from catalog arithmetic.
