# Stage 7 — Economy

**Verdict: WORKS-WITH-GAPS.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/machinery-labor.md#Fuel and logistics`: bulk tiers (1,000 L/5%, 500 L/2%,
no stacking), 15c/L delivery fee, catalog/shock/macro diesel quote, grade and
contamination stamps with one exit gate, and a priced yard-tank leak. `lat.md/finance.md`
says scoring reads ledger balances, so mis-booked fuel changes NAV.

## What works — real price and capacity levers

- Bulk tiers are live: `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`
  (:16–19) → `#fuelBulkDiscountRate` (:27–35) → `#fuelDeliveryCostCents` (:42–55).
  The observation publishes the same ladder (`engine/observe.ts:293–300`).
- Macro/shock coupling is live in `engine/machinery.ts#dieselQuoteCentsPerL`
  (:1424–1455), called from refuel (`machinery-logistics.ts:845–853`), work-order
  costs (`scheduler/index.ts:2135–2141`) and observation (`observe.ts:287–292`).
- Reserve genuinely changes throughput: `FUEL_EMPTY` dispatch gate
  (`machine-capability.ts:290–305`), dry-burn pause (`machinery-system.ts:588–600`)
  and preflight refusal (`registry-work-order-activation.ts:961–996`).
- The priced leak seam is live: `fuel-pricing.ts#postFuelTankLeakCostOnce`
  (:262–308) called from `machinery-system.ts:2192` (leak at :2172, reserve draw
  at :2181), posting `repairs` debit (850c/L containment) + `fuel` debit
  (1,200c/L cleanup) / `cash` credit once per tank/year/day.
- Clean opening stock and grade-stamped deliveries exist
  (`scenario.ts#OPENING_DIESEL_LOT`:70–80; `machinery-system.ts:1184–1188`).

## What is broken or missing for the agent

- **M2 — discount is not conserved from purchase to consumption.** Acquisition
  uses `fuelDeliveryCostCents(litresPurchase, price)` (`machinery-logistics.ts:1013,
  1263, 1364`), which picks a tier from the delivered quantity. Consumption uses
  `deliveredFuelPriceCentsPerL(burnLitres, price)` (`machinery.ts:1378–1389`) via
  `fuelConsumptionPosting` (:1365) and `scheduler/index.ts:2155`, picking a tier
  from the burn quantity. Two 600 L buys each get 2%, but a 1,200 L burn gets 5%;
  the book carries no lot price, so "careful bulk buying lowers real cost" is not
  representable from the ledger.
- **H1 impact.** Even where the agent does buy in bulk, the double expense
  (stage 6) makes the apparent cost roughly double, so the economy cannot be
  trusted from `get_financial_report`.
- **M4 — cheap bad fuel is not a live trade-off.** The contamination/uplift chain
  has no producer and no stamper (stage 3): `stampMachineFuelQuality`
  (`machinery.ts:2238`) has no caller; `fuelLotOutletGate(lot,'burn')`
  (`fuel-pricing.ts:163`) has no refuel caller; `fuelQualityUpliftPct`
  (`machinery.ts:2221`) therefore stays 0. The docs advertise a real quality
  trade-off that a season cannot exercise.
- **L1/L2** (no burn forecast; flat 5 L floor) also limit economic planning.
- Not a finding: the delivery fee floor asymmetry (L4) and fractional-shortfall
  throw (M5) are recorded in stages 2 and 6.

## Fix (summary; full fix in findings-and-fixes.md)

Price each acquired diesel lot once at acquisition, persist that delivered
`centsPerL` on the lot, and consume it FIFO in `fuelConsumptionPosting` /
`postWorkOrderCosts` instead of re-deriving a tier from burn litres. Complete H1
first; then wire the lot gate and `stampMachineFuelQuality` so grade/contamination
change burn and decisions.
