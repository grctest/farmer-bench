# Stage 5: Operation, capacity, buffers and refuel — Planter (16-row)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `planter_16row`, planter, tier T2, operation(s) `plant`, 150 hp tractor, 12.2 m, 9 ac/h (published acres_per_hour), 21 days lead, 6,500,000¢ new / 3,412,500¢ used / 146,250¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `schedule_work` derives capacity from catalog `working_width_m`/`acres_per_hour`; caller `implementWidthM`/`speedKmh` are bounded and cannot mint capacity. | `src/farmbench/tools/registry-work-orders.ts:627-767 (9 ac/h (published acres_per_hour))` | source-verified |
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

- **PLANTER-S1 (Medium, open):** Advertised working width and field capacity are not published to the agent — see `findings-and-fixes.md`.
- **PLANTER-D1 (Low, open):** Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts` — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- PLANTER-OVERDUE-STAND: current `applyPlantCompletion` reads the bound implement's `calibrationDays.planter` and multiplies population and seed quality (`src/farmbench/engine/crop-completion.ts:814-855`); the `PLANTER_UNCALIBRATED` notice is no longer the only consequence.
- PLANTER-FUEL-UPLIFT: overdue planter draft is charged through `calibrationFuelUpliftPct` in `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:801-837`), not merely disclosed.
