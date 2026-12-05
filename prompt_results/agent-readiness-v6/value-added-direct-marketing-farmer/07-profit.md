# 7 Profit — Not verifiable (no run); source arithmetic only

Trace (source-verified): raw lot value (booked `valueCents`) + transformation
cost capitalised into finished lot (`outputValueCents=consumedValue+labour+
energy+packaging`, `value-added-processing.ts:767`); sale posts cash/crop_sales
once via `sellSpotLot`/`postLedgerEntry` (`ledger.ts`); NAV via
`scoring.ts#scoreFarmRun/computeDetailedNav` (inventory at lot value,
structures at resale); invariants `assertValueAddedState`
(`state/invariants-extra.ts:907`: caps, unique line ids, valid kinds; called
from `invariants.ts:149`).

Source-derived register arithmetic per kg input (labour = min×25/60,
energy per PROCESSING_LINES), before raw-lot cost and capital amortisation:

| Line | Yield×price | Labour+energy/kg | Gross margin/kg (pre-raw) |
|---|---|---|---|
| cheese | 0.11×8500=935c | 7.5+420=427.5c | +507.5c |
| butter | 0.045×9500=427.5c | 3.75+260=263.75c | +163.75c |
| canning | 0.9×1200=1080c | 5.8+310=315.8c | +764c |
| freezing | 0.97×1500=1455c | 2.5+480=482.5c | +972c |
| curing | 0.72×3000=2160c | 9.2+540=549c | +1611c |

Capital payback at gross margin (pre-raw, pre-spoilage, full capacity every
day — optimistic bound): cheese 9,000,000/507.5≈17,734kg ≈148 days at
120kg/d; canning 3.2M/764≈4,188kg ≈18d at 240kg/d. These are arithmetic
bounds, **not** a profitability claim: raw milk/produce/meat must be grown
or collected (cost not in register), capacity utilisation, spoilage (60%
haircut), direct-channel capacity/standing/labour, and cash to buy lines
(3.2M–9M c) all intervene. No fixed-seed 365-day run was executed (operator
override), so persona profitability = **Not verifiable**.

Repeatability: second batch same day bounded by daily capacity counter
(persisted `processedTodayKgByLine` day-keyed); second day resets by dayKey.
Year boundary: shelf-life arithmetic uses yearIndex×365+day ordinal — no
365-day reset fault traced in source. Traceability: `recordChainAudit` on
every batch; `traceabilityComplete` gate at sale.
