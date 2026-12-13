# Findings and fixes - diesel

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**; all findings are source-verified.

## D-01 - Full-tank winter swap charges or consumes litres without adding any

- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:940-950` (`winterSwap`, `fill`), `:982-998` (pump write), `:1064-1067`, `:1103-1108` (yard consume and write).
- **Why it matters:** With `space <= 0`, `fill = min(litres, capacity)`, cash or yard litres leave at `fill`, and the tank is written as `refuelTank(0, tankBefore, capacity) = tankBefore`. The fuel is destroyed: inventory (or cash) falls while the tank stays exactly where it was. No notice records a discard.
- **Exact fix:** Either refuse a winter request on a full tank with a named code (`TANK_FULL`, `enablingTool: refuel`) and require the agent to burn or drain first, or model the swap explicitly: remove the old litres from the tank, post them as drained fuel (inventory or a priced disposal), and add the new litres - never charge for litres that are not stored. Do not report `litres: fill` for a swap that stores none.
- **Positive regression:** Refuel a full machine with `grade: winter`; assert either a clean `TANK_FULL` refusal or a tank that gains the purchased litres after the old load is accounted, with no unexplained litre loss between inventory and tank.
- **Negative regression:** A half-full tank with `grade: winter` still fills to capacity and stamps `winterDiesel`.

## D-02 - Fractional shortfall throws inside delivery pricing

- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:932-950` (`space`, `fill`), `:1034` (`shortfall`), `:1052` and `:1310` (`fuelDeliveryCostCents`); `src/farmbench/engine/fuel-pricing.ts:46-48` (integer guard throws a `RangeError`).
- **Why it matters:** Tank levels are stored with two decimals (`src/farmbench/engine/machinery.ts:1575`, `machinery-logistics.ts:1107-1108`), so `space` and therefore `shortfall` can be fractional. `fuelDeliveryCostCents` requires a safe integer and throws; the dispatcher classifies an unexpected throw as `HARNESS_ERROR`, so an ordinary refuel that exceeds yard stock crashes instead of scheduling a delivery.
- **Exact fix:** Round the delivery quantity once at the boundary - `const deliveryLitres = Math.ceil(shortfall)` - and use it for both `fuelDeliveryCostCents` and the scheduled `quantity`, or make `fuelDeliveryCostCents` accept finite non-negative litres and round the cents. Keep the tank write on the exact fractional value.
- **Positive regression:** Set a tank to 100.5 L with capacity 200 L and an empty yard, then refuel 200 L; assert an `OK` result with a scheduled delivery and no thrown error.
- **Negative regression:** The integer case still schedules the same litres and posts the same cents as before.

## D-03 - Overfill is silently truncated instead of rejected

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:948-950`, `:986-993`, `:1103-1108`; helper `src/farmbench/engine/machinery.ts#refuelTank:668-681` and `TANK_OVERFILL_CODE:635`.
- **Why it matters:** The helper can report `TANK_OVERFILL` through `withResult: true`, but the tool never asks for it. An agent requesting 500 L into a tank with 10 L of space gets `OK` and 10 L, with no indication that 490 L were dropped. That is the silent clamp the audit brief calls out.
- **Exact fix:** Call `refuelTank(tankBefore, litres, capacity, true)` and, on `ok: false`, return the `TANK_OVERFILL` code with `litres` and `overflowL` (or explicitly return `PARTIAL_FILL` with both numbers). Keep `TANK_FULL` for zero space.
- **Positive regression:** Refuel 500 L into 10 L of space; assert a specific overfill/partial code naming the accepted and rejected litres.
- **Negative regression:** A request within space returns `OK` with the full requested litres.

## D-04 - Burn is priced with the delivery fee and bulk tier

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:2042-2084`; `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL:1439-1450`, `#fuelConsumptionPosting:1400-1436`.
- **Why it matters:** `dieselQuoteCentsPerL` is computed first and then discarded in favour of `deliveredFuelPriceCentsPerL`, which adds `FUEL_DELIVERY_FEE_CENTS_PER_L` and applies `fuelBulkDiscountRate(burnLitres)`. Consumption is not a delivery, so a large burn is discounted 5% and a small one is charged a delivery fee it never incurred. The same formula can also fall below the published floor when a shock lowers the quote, because it lacks the `Math.max` that `fuelDeliveryCostCents` applies.
- **Exact fix:** Price burn at `dieselCentsPerL` (the shared quote), optionally with a documented storage/handling adjustment, and reserve `deliveredFuelPriceCentsPerL` for actual deliveries. If a volume effect is wanted on burn, justify it as a separate named factor rather than reusing the delivery tier.
- **Positive regression:** A 1,200 L burn is valued at the quote, not at quote x 0.95 plus a 15c/L fee.
- **Negative regression:** A 100 L burn and a 1,200 L burn are valued at the same cents per litre.

## D-05 - Catalog quote adjustments are dead data

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/catalog/data/products/fuel.json` (`quote_adjustments`: yard delivery 15c/L, pump 20c/L), schema at `src/farmbench/catalog/products.ts:87`; live constants `src/farmbench/engine/fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L` and `src/farmbench/engine/machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`.
- **Why it matters:** A catalog number that no code reads is a false authority: an operator can edit it and see no change, and the two copies can drift silently.
- **Exact fix:** Read the adjustments from the loaded diesel product in `refuel`/`fuelDeliveryCostCents`, or remove them from the catalog row and add a parity assertion pinning the engine constants to the published document.
- **Positive regression:** Changing the catalog delivery adjustment changes the quoted delivery cost.
- **Negative regression:** With the shipped values, the quoted cost is identical to today's.

## D-06 - Economics not attributable

- **Severity: Low**
- **Evidence class: source-verified for provenance; needs-runtime for the economic claim**
- **Where:** `src/farmbench/catalog/data/products/fuel.json` (`source: "13 §3 additional operational anchors"`, `confidence: low`); no fixed-seed season.
- **Why it matters:** Diesel cost per operation cannot be judged against revenue from source alone, especially with provisional burn rates.
- **Exact fix:** Run a fixed-seed 365-day season and record fuel litres, cost and share of gross margin per enterprise.
- **Positive regression:** A calibrated season attributes a bounded fuel share.
- **Negative regression:** A high-price seed raises the share without a harness fault.
