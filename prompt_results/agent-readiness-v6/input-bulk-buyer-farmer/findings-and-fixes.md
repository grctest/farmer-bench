# Findings and fixes

## IB-1 (F-01) — High — Delivered yard diesel is ungraded and cannot be burned
- **Owner:** `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel` (line 1360) / `#scheduleFuelDelivery` (line 1278) and `#refuelToolEntry` (line 822, ungraded-lot refusal at ~1062-1072); grade reader `src/farmbench/engine/machinery.ts#persistedFuelGrade`.
- **Evidence (source-verified):** a yard restock schedules a delivery whose lot carries no `fuelGrade` (the handler comments that the delivery grade is not persisted). On a machine draw, any drawn lot with `grade === null` is refused with a reason rather than assumed summer/winter. Opening diesel is graded summer (`scenario.ts#OPENING_DIESEL_LOT`), so the defect bites after the opening stock is consumed.
- **Fix:** persist a grade on delivered diesel lots (default `summer`, or carry the ordered grade through `scheduleFuelDelivery`), and let `persistedFuelGrade` treat a legacy ungraded yard lot as summer with a notice. Keep winter protection derived from the drawn lots, never the caller label.
- **Positive regression:** drain the yard, `refuel` 500 L without `machineId`, advance to delivery, then `refuel` a machine → succeeds and the machine tank receives graded litres.
- **Negative regression:** caller `grade: winter` on a summer yard lot → succeeds but `ignoredArgs: ['grade']` and no winter stamp; machine cold-start risk unchanged.

## IB-2 (IB-04/F-03) — Medium — Energy beta is never applied
- **Owner:** `src/farmbench/engine/input-market.ts#macroCouplingReadout` (line 68), `#macroAdjustedUnitPriceCents` (line 118).
- **Evidence (source-verified):** `macroCouplingReadout` returns `energyMovePct: 0`; no caller supplies an energy move. Diesel's 0.6 and fertilizer's 0.25 energy betas are dead.
- **Fix:** derive an energy move from the market/power state and thread it through both the readout and the quote, or document the leg as intentionally zero.
- **Positive regression:** energy move +10% raises diesel quote ≈6% and the readout reports 10.
- **Negative regression:** 0% move keeps the quote byte-identical.

## IB-3 (F-07) — Low — Prepaid input deliveries are not on the payable wall
- **Owner:** `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS` (line 52).
- **Evidence (source-verified):** the set omits `input_delivery`, so `upcomingObligationItems` skips prepaid orders; `inputOrdersInTransitCents` is the only exposure read.
- **Nuance:** the cash is already spent, so this is a forecasting gap rather than an unpaid liability.
- **Fix:** add a labelled non-payable in-transit row (or document the omission as by-design).
- **Positive regression:** pending diesel order appears as in-transit and does not raise payable totals.
- **Negative regression:** lease payment still appears as a payable.

## IB-4 — Low — Delivered fuel price floors the base at 120c/L
- **Owner:** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`.
- **Evidence (source-verified):** `baseCentsPerL = Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`, so a catalog or shock quote below 120c/L never lowers the delivered price (only raises it).
- **Fix:** use the supplied quote when provided (`dieselCentsPerL ?? DIESEL_PRICE_CENTS_PER_L`) and keep the fallback only for standalone callers.
- **Positive regression:** diesel quote 100c/L → delivered price (100+15)×litres less tier, below the 120c basis.
- **Negative regression:** no quote → 120c fallback unchanged.

## Resolved / not reproduced (re-verified in current source)
- IB-01: shock system created in `src/farmbench/engine/systems.ts#catalogSystemOptions` (line 104).
- IB-02: `inventoryCarryChargeNight` wired into `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 188).
- IB-03: `chemical_dealer` and `fuel_terminal` carry `bulk_discounts` in `src/farmbench/catalog/data/products/manifest.json`.
