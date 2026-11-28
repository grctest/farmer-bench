# Stage 5: Operation, capacity, buffers and refuel — Baler + hay equipment

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `baler_hay_equipment`, baler, tier T1, operation(s) `bale_straw + bale_forage`, 75 hp tractor, 1.5 m, width-derived (acres_per_hour null), 7 days lead, 3,500,000¢ new / 1,837,500¢ used / 78,750¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `schedule_work` derives capacity from catalog `working_width_m`/`acres_per_hour`; caller `implementWidthM`/`speedKmh` are bounded and cannot mint capacity. | `src/farmbench/tools/registry-work-orders.ts:627-767 (width-derived (acres_per_hour null))` | source-verified |
| Reachable | Operator-hours and machine slots come from `capacityResourcesForState`; a non-trafficable field queues without fuel. | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState; src/farmbench/tools/registry-work-orders.ts:2167-2181` | source-verified |
| Executed | The power unit — not the tractor-drawn implement — enters the fuel regime; `workOrderFuelBurnL` returns 0 for null-capacity/null-rate implements so no phantom implement fuel appears. | `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL:705-746` | source-verified |
| Effective | 120¢/L + 15¢/L delivery, 2% at 500 L, 5% at 1,000 L, 5 L reserve via `deliveredFuelPriceCentsPerL`/`fuelBurnAgainstReserve`; terrain and calibration uplift apply at the tick draw. | `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL:1099-1110,#fuelBurnAgainstReserve:1221-1241; src/farmbench/engine/fuel-pricing.ts:1-31` | source-verified |
| Observable/recoverable | `FUEL_RESERVE_LOW` / `FUEL_GELLING_RISK` notices and a dry tank pauses the order with an actionable refuel step. | `src/farmbench/engine/machinery-system.ts:414-420,1451-1480` | source-verified |
| Settled/durable | Fuel is debited to `fuel` and credited to `inventory` once at the marginal delivered price; work advances only the hours/rate allowed. | `src/farmbench/engine/machinery.ts#fuelConsumptionPosting:1072-1096` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

- **BALER-S1 (Medium, open):** Advertised working width and field capacity are not published to the agent — see `findings-and-fixes.md`.
- **BALER-D1 (Low, open):** Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts` — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- BALER-CALIBRATION-KIND — FIXED (partial): `CALIBRATION_KINDS` now includes `'baler'` and `calibrationKindsForMachine` maps `baler` machines to `['baler']` (`src/farmbench/engine/calibration.ts:56`, `src/farmbench/tools/registry/machinery-logistics.ts:99`). The bounded quality debit itself is still unwired — see BALER-B-01.
