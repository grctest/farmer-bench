# Findings and fixes

Re-derived from current source on 2026-12-29 for the diesel entity. All findings below are **source-verified**; no runtime dispatcher probe was executed, so none is claimed as runtime-confirmed. Prior caveat IDs are retained where the behaviour is still visible in today's code.

## Ranked summary

| ID | Severity | Status | One-line finding |
| --- | --- | --- | --- |
| D-02 | High | open | Fractional refuel shortfall throws `HARNESS_ERROR` from `fuelDeliveryCostCents` |
| D-04 | High | open | Tankless/TMR burn is priced at the delivered price (fee + per-operation bulk tier) |
| D-05 | High | open | `order_input` diesel bypasses the 2,000 L yard cap and delivers ungraded diesel that `refuel` refuses |
| D-03 | Medium | open | Machine overfill is silently truncated and returns `OK`; `TANK_OVERFILL` is unregistered |
| D-07 | Medium | open | Catalog `quote_adjustments` and `fuel_terminal` bulk tiers are duplicated as code constants and unused by the refuel path |
| D-08 | Medium | open | `get_observation` `fuel.quoteCentsPerL` omits the catalog diesel row |
| D-06 | Low | open | Fuel spend is fragmented across `fuel` and `fuel_expense`; no delivered-price component attribution |
| D-09 | Low | open | `supplyShockRationingPct` has no clock guard and relies on callers pre-filtering |
| D-01 | — | not reproducible | Full-tank winter swap destroying litres is not present in the current tree |

No Critical finding was identified.

---

### D-02 — High — fractional refuel shortfall throws a harness error

**Evidence:** source-verified. `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`: `tankBefore` and `space = capacity - tankBefore` are 2-decimal (burn and refuel round to 2 dp), `fill = Math.min(litres, space)` and `shortfall = fill - fromYard` can be fractional. `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` rejects a non-safe-integer `litres` with `RangeError`. `src/farmbench/tools/tool-codes.ts#classifyToolError` maps an unexpected `RangeError` to `HARNESS_ERROR`, failing the attempt. The pump branch has the same shape: `costCents = fill * (quote + 20)` is not rounded, so a fractional `fill` can reach `postLedgerEntry` with fractional cents.

Reachable example (source arithmetic): a 200 L tank at 199.5 L, an empty yard tank, and `refuel` with `litres: 10` → `fill = 0.5`, `fromYard = 0`, `shortfall = 0.5` → `fuelDeliveryCostCents(0.5, 120)` throws.

**Fix:** in `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, round the tank fill/shortfall to an integer litre (or make `fuelDeliveryCostCents` accept a finite fractional volume and round the result cents), and round `costCents` on the pump branch with `Math.round`. Keep the integer-only guard at the engine boundary only where a whole-litre contract is truly required.

**Positive regression scenario:** machine tank 199.5/200 L, yard stock 0 L, refuel 10 L → call returns a clean domain result (either a 0.5 L or 1 L delivery or a `VALIDATION_ERROR` with the exact reason); no `HARNESS_ERROR`; cash and tank reconcile.
**Negative regression scenario:** integer-litre yard refuel of 500 L still charges 66,150 c (132.30 c/L) and adds exactly 500 L; 1,000 L still charges 128,250 c.

---

### D-04 — High — burn is priced with the delivery fee and bulk tier

**Evidence:** source-verified. `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` prices a tankless machine's `burnLitres` with `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL(burnLitres, quote)` — which adds `FUEL_DELIVERY_FEE_CENTS_PER_L` (15) and applies `fuelBulkDiscountRate(burnLitres)` as if the operation were a bulk delivery. `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` does the same for the TMR mixer path (`src/farmbench/tools/registry/inputs.ts`). This is an economic authority error: operating burn is not a delivered purchase, and the tier is keyed on a single operation's litres rather than a delivery.

Source arithmetic at the 120 c/L base: a 7 L/h tankless tractor hour is billed 7 × 135 = 945 c instead of 7 × 120 = 840 c (+12.5%); a 600 L operation would incorrectly receive the 2% tier on self-consumed fuel.

**Fix:** add a burn-price helper in `src/farmbench/engine/machinery.ts` (e.g. `fuelBurnPriceCentsPerL(quote)` = shock/macro quote, no delivery fee or tier) and use it in `postWorkOrderCosts` and `fuelConsumptionPosting`; keep `deliveredFuelPriceCentsPerL` only for `orderYardFuel`/`scheduleFuelDelivery`.

**Positive regression scenario:** a 1 h, 7 L/h tankless operation at the canonical 120 c/L quote posts `fuel` = 840 c and `burnLitres` = 7; a 500 L yard delivery still posts 66,150 c delivered.
**Negative regression scenario:** an on-board-tank machine that refuels then burns posts no second fuel expense (`onBoardTank` guard remains), and the 1,000 L delivery keeps its 5% tier.

---

### D-05 — High — `order_input` is a second diesel path that bypasses the yard cap and grade stamp

**Evidence:** source-verified. `src/farmbench/tools/registry/inputs.ts` (`order_input`) accepts `productId: 'diesel'` and calls `src/farmbench/engine/input-market.ts#placeInputOrder`. That path:
- checks only `INPUT_STOCK_CAPS.fuel = 50_000` (`src/farmbench/engine/input-market.ts`), never `YARD_TANK_CAPACITY_L` (2,000);
- schedules `kind: 'input_delivery'`, not `fuel_delivery`;
- `deliverDueInputOrders` mints an inventory lot with no `fuelGrade` and no `storageStructureId: 'fuel_tank'`;
- `refuelToolEntry` then refuses the lot in `consumeDiesel`/`persistedFuelGrade`: `VALIDATION_ERROR`, "drawn diesel lot has no persisted fuel grade".

The path also skips the 15 c/L delivery fee and uses the supplier's catalog bulk discount rather than the yard delivery tier. It is an unadvertised duplicate delivery route that produces unusable diesel and breaks the 2,000 L bound.

**Fix:** in `src/farmbench/tools/registry/inputs.ts` (`order_input`), reject `product.category === 'fuel'` with a domain code that redirects to `refuel` (the fuel-specific delivery path). Alternatively route it through `scheduleFuelDelivery` with the yard capacity check, delivery fee and `fuelGrade: 'summer'` stamp. Prefer the explicit redirect so one tool owns fuel delivery.

**Positive regression scenario:** `order_input({productId: 'diesel', quantity: 100})` returns a rejection naming `refuel`; no scheduled item, no cash movement; `refuel({litres: 100})` still schedules one graded 100 L `fuel_delivery`.
**Negative regression scenario:** a non-fuel input (e.g. `fertilizer-n`) keeps its current `order_input` delivery; a yard diesel order over the remaining capacity still returns `TANK_CAPACITY`.

---

### D-03 — Medium — machine overfill is silently truncated

**Evidence:** source-verified. `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` computes `fill = Math.min(litres, space)` and continues to `code: 'OK'`; it never calls the `refuelTank(..., true)` overload that returns `TANK_OVERFILL`. `src/farmbench/engine/machinery.ts#TANK_OVERFILL_CODE` is `'TANK_OVERFILL'`, but that literal is absent from `src/farmbench/tools/tool-codes.ts`, so wiring the overload without registering the code would cause an unknown-code failure. No litres are minted (fill is clamped), but the gate contract ("a top-up above capacity rejects specifically") is unmet and the caller sees an `OK` for a different quantity than requested.

**Fix:** in `refuelToolEntry`, use `const result = refuelTank(tankBefore, litres, capacity, true)`; on `!result.ok`, return `code: 'TANK_OVERFILL'` with `requestedL`, `spaceL`, `capacityL`, `fuelTankL` and an `enablingTool` pointer, before any ledger/inventory mutation. Register `TANK_OVERFILL` in `src/farmbench/tools/tool-codes.ts` (`CANONICAL_TOOL_ERROR_CODES` and `DOMAIN_REJECTION_CODES`).

**Positive regression scenario:** `refuel({machineId, litres: capacity + 1})` returns `TANK_OVERFILL`, leaves tank, ledger and cash unchanged.
**Negative regression scenario:** `refuel({machineId, litres: remainingSpace})` returns `OK` and fills exactly to capacity; `space === 0` still returns `TANK_FULL`.

---

### D-07 — Medium — catalog delivery fee and tier bands are not the live authority

**Evidence:** source-verified. `src/farmbench/catalog/data/products/fuel.json` publishes `quote_adjustments` (`yard-delivery-fee` 15, `elevator-pump-surcharge` 20) and `src/farmbench/catalog/data/products/manifest.json` publishes `fuel_terminal.bulk_discounts` (500 → 200 bps, 1,000 → 500 bps). The field is parsed by `src/farmbench/catalog/products.ts` but has no consumer; the live values are `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L`, `src/farmbench/engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`, and `#FUEL_BULK_DISCOUNT_TIERS`. Wholesale `order_input` reads the catalog supplier policy; the `refuel` path does not. A catalog edit would silently change one path but not the other.

**Fix:** resolve the delivery fee, pump premium and bulk tiers from the loaded `ProductCatalog` in `refuelToolEntry`/`orderYardFuel`/`scheduleFuelDelivery` (and the observation fuel block), keeping the code constants only as documented fallbacks when no catalog is supplied. Add a catalog-loader or parity assertion that the diesel `quote_adjustments` and `fuel_terminal.bulk_discounts` equal the fallback constants.

**Positive regression scenario:** editing only `fuel.json` `yard-delivery-fee` to 18 changes a 500 L yard delivery cost and the observation `deliveryFeeCentsPerL` to 18; the parallel shipment and `order_input` stay consistent.
**Negative regression scenario:** a catalog with both the delivery fee and tier band present and equal to the published constants produces byte-identical costs to today (no accidental double-fee).

---

### D-08 — Medium — observation quote omits the catalog diesel row

**Evidence:** source-verified. `src/farmbench/engine/observe.ts#buildObservation` (fuel block) calls `dieselQuoteCentsPerL({ yearIndex, day, supplyShocks, market })` without `catalogProduct`, while `refuelToolEntry` passes `context.catalog.products.products.find(p => p.id === 'diesel')`. With the shipped 120 c/L row the two agree, but a catalog base edit (the stated catalog authority) would split the displayed quote from the settlement quote.

**Fix:** resolve the diesel row from `ObservationOptions.catalog` and pass `catalogProduct` into `dieselQuoteCentsPerL` in the observation fuel block (and any other observation quote helper).

**Positive regression scenario:** with catalog base 150 c/L, `get_observation.fuel.quoteCentsPerL` equals the quote used by `refuel` at the same clock and shocks.
**Negative regression scenario:** a catalog-less fixture still publishes the 120 fallback and the existing observation snapshot does not change.

---

### D-06 — Low — fuel economics are fragmented and not attributable

**Evidence:** source-verified. `refuel` posts `fuel_expense` (`machinery-logistics.ts` pump and yard branches), while `postWorkOrderCosts` and TMR `fuelConsumptionPosting` post `fuel`. Both accounts exist (`src/farmbench/engine/ledger.ts`, rows `fuel` and `fuel_expense`). The `refuel` result exposes `costCents`/`effectiveCentsPerL`, and `orderYardFuel` exposes `discountRate`/`discountCents`, but there is no component breakdown of base price, shock multiplier, macro move, delivery fee and discount, and no per-machine/per-operation attribution. A fuel P&L requires summing two accounts.

**Fix:** either consolidate fuel postings onto `fuel` (or map both in `buildFinancialReport`) and add a `fuelPricing` result block `{ catalogBaseCentsPerL, shockMultiplier, macroMovePct, deliveryFeeCentsPerL, bulkDiscountRate, deliveredCentsPerL }` to `refuel` and `get_observation.fuel`.

**Positive regression scenario:** a financial report's total fuel expense equals the sum of all refuel/burn postings across both accounts; a machine refuel result attributes base, fee and discount, and their sum equals `costCents`.
**Negative regression scenario:** a 0-delivery call still returns no attribution noise and no ledger posting.

---

### D-09 — Low — `supplyShockRationingPct` has no clock guard

**Evidence:** source-verified. `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct(records, category)` tests only `record.status === 'active'`, not `supplyShockExpired(record, clock)`. Every current live caller (`placeInputOrder`, `revalidateSupplyShockExposure`, `market-rhythm.ts`) filters with `activeSupplyShocks` first, so no current live path taxes an expired shock — D-09 is a robustness/API-shape issue, not a live leak.

**Fix:** accept an optional clock in `supplyShockRationingPct` and filter expired records when it is supplied; or document and enforce the active prefilter via a mandatory-aware helper name.

**Positive regression scenario:** passing raw records including a shock on its expiry day and a clock at the expiry day yields 100% (no rationing).
**Negative regression scenario:** an active shock inside its window still returns its cap.

---

### D-01 — prior caveat, not reproducible

The cited prior caveat "full-tank winter swap destroys litres" is **not present** in the current tree: `refuelToolEntry` returns `TANK_FULL` when `space <= 0` and performs no drain or grade replacement; no other code path swaps a full tank's fuel. The remaining real limitation is that no grade-swap mechanism exists: winter protection requires available tank space, so a nearly full tank can only be blended by adding winter grade into the remaining space.

---

## Regression-test placement

- D-02/D-03: a new unit test beside the fuel tool tests (cover fractional shortfall, overfill and pump rounding).
- D-04: extend the scheduler/work-order cost test to assert `fuel` cents for a tankless operation equal `burn × undelivered quote`.
- D-05: assert `order_input` rejects `diesel` and that `refuel` remains the sole graded delivery path.
- D-07/D-08: loader observation test with a modified diesel base/fee.

---

## Implementation status (2027-01-01)

All findings below were re-checked against the current tree, fixed at the root cause, and verified with targeted tests. Regression tests live in `tests/unit/entity-readiness/input-diesel.test.ts`.

| ID | Severity | Status | Files / symbols changed | Evidence |
| --- | --- | --- | --- | --- |
| D-02 | High | Implemented and verified | `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (accepts finite non-negative fractional litres and rounds integer cents); `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (pump cost rounded with `Math.round`) | `input-diesel.test.ts` "D-02 fractional refuel shortfall settles cleanly" (fractional yard stock → 99.5 L shortfall settles in integer cents; fractional space is a domain code, not `RangeError`); `tests/fuel-pricing.test.ts`, `tests/unit/w3-fuel.test.ts` unchanged and passing |
| D-04 | High | Implemented and verified | New `src/farmbench/engine/fuel-pricing.ts#fuelBurnPriceCentsPerL` (re-exported from `machinery.ts`); used in `src/farmbench/engine/machinery.ts#fuelConsumptionPosting`, `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/engine/animal-enterprises.ts#postFishHarvestCosts`, `src/farmbench/engine/workforce.ts#estimatedWorkOrderCostCents` and the TMR path in `src/farmbench/tools/registry/inputs.ts` | `input-diesel.test.ts` "D-04 burn is priced at the undelivered quote" (7 L → 840 c, tankless work-order debit = `round(7 × quote)`); `w3-fuel.test.ts` still green |
| D-05 | High | Implemented and verified (fixed in-tree before this pass) | `src/farmbench/engine/input-market.ts#placeInputOrder` (`TANK_CAPACITY` 2,000 L guard, 15 c/L fee, macro quote), `#deliverDueInputOrders` (`storageStructureId: 'fuel_tank'`, `fuelGrade: 'summer'`) | `input-diesel.test.ts` "D-05 single graded diesel delivery path holds"; `tests/unit/agent-readiness-v6-input-bulk-buyer-farmer.test.ts` IB-F01/IB-F03 (order_input diesel burnable, cap refused, fee+tier charged) |
| D-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` uses `refuelTank(…, true)` and returns `TANK_OVERFILL` with `requestedL`/`spaceL`/`overflowL` before any mutation; `TANK_OVERFILL` registered in `src/farmbench/tools/tool-codes.ts` (`BOUNDARY_RESULT_CODES` and `DOMAIN_REJECTION_CODES`) | `input-diesel.test.ts` "D-03 overfill is refused specifically" (rejection leaves 190/200 L tank, ledger and cash unchanged; exact-space fill still reaches capacity) |
| D-07 | Medium | Implemented and verified | New catalog resolvers in `src/farmbench/engine/fuel-pricing.ts`: `fuelDeliveryFeeCentsPerL`, `elevatorPumpPremiumCentsPerL`, `fuelBulkDiscountTiers`, `fuelDeliveryPricingConfig`; `fuelBulkDiscountRate`/`fuelDeliveryCostCents` accept resolved fee/tiers; wired through `machinery-logistics.ts` (`refuelToolEntry`, `orderYardFuel`, `scheduleFuelDelivery`) and `observe.ts` (fuel delivery ladder) | `input-diesel.test.ts` "D-07 catalog rows are the live delivery authority" (published rows equal the fallback constants; editing only `fuel.json` `yard-delivery-fee` to 18 moves the refuel cost and the observation `deliveryFeeCentsPerL` to 18) |
| D-08 | Medium | Implemented and verified (fixed in-tree before this pass) | `src/farmbench/engine/observe.ts#v6ObservationViews` receives the catalog diesel product and supplier policy; `fuel.quoteCentsPerL` built from `dieselQuoteBreakdown` | `input-diesel.test.ts` "D-08 observation quote shares the catalog diesel row" (150 c/L catalog base drives both observation and refuel quotes) |
| D-06 | Low | Implemented and verified | `src/farmbench/engine/machinery.ts#dieselQuoteBreakdown`; `fuelPricing` block added to `refuel` result (pump and yard), `orderYardFuel` and `get_observation.fuel`; `financial-report.ts` already maps both `fuel` and `fuel_expense` into one fuel category | `input-diesel.test.ts` "D-06 refuel publishes an attributed fuelPricing block" (base/fee/tier/delivered price sum to `costCents`; observation exposes the same quote components) |
| D-09 | Low | Implemented and verified | `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct` accepts an optional clock and filters expired records when supplied; live callers in `machinery-logistics.ts` and `input-market.ts` pass the clock | `input-diesel.test.ts` "D-09 rationing helper honours an explicit clock" (raw record on its expiry day yields 100% cap; in-window still 60%) |
| D-01 | — | Not reproducible (no code change) | `refuelToolEntry` now also supports `drainFirst` to dispose of a summer tank at the quoted price before a winter refill; no silent litre destruction | source inspection; `TANK_FULL` behaviour retained |

### Intentional behavior changes

- `refuel` now returns `TANK_OVERFILL` (registered result code) instead of silently clamping a top-up larger than remaining capacity.
- Operating burn (tankless machines, TMR, fish-harvest settlement, workforce cost estimate) is priced at the live diesel quote without the delivery fee or bulk tier; delivered purchases keep fee + tier.
- `get_observation.fuel` adds `fuelPricing` and now reads delivery fee / pump premium / bulk tiers from the catalog rows.

### Reference/golden artifacts

Behavior-changing edits alter fuel settlement cents, refuel result data and observation payloads. Any golden/reference artifact capturing a run with tankless burn, `refuel` results or observation fuel blocks is stale relative to this tree: `docs/reference/scripted-year-baseline.json`, `docs/reference/consequence-wheat-730d-baseline.json` and the tool reference snapshots under `docs/reference/tools/`. Artifacts were not regenerated (per instructions), so comparisons across this change should be re-baselined before being treated as regressions.
