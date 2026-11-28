# Stage 5: Operation, capacity, buffers and refuel — Subsoiler

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `subsoiler`, tillage, tier T1, operation(s) `till (deep_till settings)`, 150 hp tractor, 3 m, width/speed-derived (working_speed_kph 5, acres_per_hour null), 7 days lead, 900,000¢ new / 472,500¢ used / 20,250¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `schedule_work` derives capacity from catalog `working_width_m`/`acres_per_hour`; caller `implementWidthM`/`speedKmh` are bounded and cannot mint capacity. | `src/farmbench/tools/registry-work-orders.ts:627-767 (width/speed-derived (working_speed_kph 5, acres_per_hour null))` | source-verified |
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

- **SUBSOILER-S1 (Medium, open):** Advertised working width and field capacity are not published to the agent — see `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- SUBSOILER-SUB-01 (depth does not change fuel burn) — FIXED: `deepTillFuelUpliftPct` derives an up-to-15% draft burn from validated `workingDepthCm`/`shankSpacingCm` and is folded into `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:772-799,801-837`).
- DEEP-TILL-SETTINGS — FIXED/live: `INVALID_TILL_SETTINGS` bounds depth and spacing at order creation (`src/farmbench/tools/registry-work-orders.ts:562-625`) and `deep_till` reduces `deepCompaction`, raises `rootingDepthCm` (`src/farmbench/engine/crop-operations.ts:1425-1462`).
