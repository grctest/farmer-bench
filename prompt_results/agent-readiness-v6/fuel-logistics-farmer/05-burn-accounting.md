# 82 / Stage 5 — Burn accounting

Trace: scheduler progress hours → `createMachinerySystem` burn → reserve draw
→ dry pause → `postWorkOrderCosts` ledger leg.

## Evidence matrix

| Gate | Trace | Evidence | Verdict |
|---|---|---|---|
| Burn computation | `machineFuelBurnL` (`engine/machinery.ts:1458-1489`): `hours*rate*(1+calibration+terrain+quality)`, 2dp rounding. Caller: `engine/machinery-system.ts:389-417` (power unit + `fuelTankL!==undefined` + operating order) | source-verified | Pass for regime machines |
| Weight uplift live | `machineWeightFuelUpliftPct` (`engine/machinery.ts:1218-1235`, ≤15%) called in `regimeFuelUplift` (`engine/machinery-system.ts:1013-1027`) together with calibration + `fuelQualityUpliftPct` + deep-till, capped 1.0. Second caller `engine/machinery.ts:2502,2534` (symbol-verified) | source-verified | Pass |
| Reserve draw / dry pause | `fuelBurnAgainstReserve` (`:1399-1419`); dry tick returns machine unchanged except tank (`machinery-system.ts:513-519`, no wear/hours); order paused `machine refuel — tank dry` (`:590-602`) | source-verified | Pass |
| Burn price | `postWorkOrderCosts` (`engine/scheduler/index.ts:1865-1939`) — see F1 | source-verified | **Fail — F1 (High)** |
| Non-regime machines | `fuelTankL===undefined` ⇒ no draw, no dry pause; scheduler charges cash instead (`:1881-1896`) | source-verified | **Fail — F4 (Medium)** |

## F1 — burn price ≠ purchase price (High)

Three different delivered-price formulas coexist:

1. **Purchase:** `dieselQuoteCentsPerL` (catalog base, shock, macro) →
   `fuelDeliveryCostCents(litres, quote)` = `litres*(max(120,quote)+15)*(1-tier(litres))`.
2. **Regime burn:** `fuelConsumptionPosting(burn, DIESEL_PRICE_CENTS_PER_L * fuelMultiplier)`
   (`scheduler/index.ts:1883-1886`) → `(120*mult+15)*(1-tier(burnLitres))`.
   Catalog base and macro move are dropped; the shock multiplier hits only
   the base, not the fee.
3. **Non-regime burn:** `burn * deliveredFuelPriceCentsPerL(burn) * fuelMultiplier`
   with a scheduler-local helper (`:1763-1768,1889-1895`) = `(120+15)*(1-tier(burn))*mult`
   — the multiplier now hits the fee too, contradicting leg 2.

Consequences (source-derived arithmetic): a 1,000L bulk buy earns 5% at
purchase, but burn is expensed per order-trip in litres typically below the
500L tier, so the tier benefit never reaches fuel expense; the regime leg
credits the `inventory` account at the phantom price rather than at lot book
value (`consumeDiesel` FIFO value, `machinery-logistics.ts:1314-1348`), so
the inventory subledger drifts from lot values. Cash is debited correctly at
purchase (prepaid), so this is expense/NAV-signal corruption, not cash mint.
The prompt's post-remediation note ("shared helper added but only feeds the
non-regime fallback") is **confirmed still open** at these owners.

## F4 — regime evasion (Medium)

Burn/dry only applies when `fuelTankL !== undefined`
(`machinery-system.ts:391,422-425`). Opening fleet power units are stamped
full (`engine/scenario.ts:608-614`), but `equipment-acquisition.ts` contains
no `fuelTankL` stamp (**source-verified absence**, grep), so a bought power
unit works indefinitely on the non-regime cash leg — never dry, never paused
for refuel — until its first `refuel`, which then stamps the tank.

## Stage verdict: Partial

Uplift composition (weight/terrain/calibration/quality), reserve floor, and
dry-pause/recovery are live; pricing truth and regime entry are not.
