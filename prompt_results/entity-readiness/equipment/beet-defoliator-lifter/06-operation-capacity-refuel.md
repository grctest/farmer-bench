# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional.** Evidence: source-verified (+ committed-artifact for diesel constants).

## Requirement → implementation trace

| Requirement | Source authority | Evidence |
|---|---|---|
| Clamp is the buffer (no grain tank); `storageCapacityAvailable` gates acceptance | `equipment.json:903` `grain_tank_bu: null`; `storage-logistics.ts#storageCapacityAvailable = max(0, capacity − used)`; `storage.ts#rootMoveResult` enforces weight-limited clamp room on transfers | source-verified |
| Full clamp blocks lifting with an actionable path | `crop-completion-harvest.ts#applyHarvestCompletion` `BIN_FULL` guard (680–737) requeues with `enablingTool:'sell_grain'`/`build_structure` — but only for bushel structures | ⚠ Finding BEET-AUD-02 |
| Clamp 10–30 days with frost protection persisted | `crop-quality.ts#rootHoldingDays` clamps `(240+720)/48 = 20` into 10–30; `rootHoldingWindowStatus`/`rootHoldingAlerts`; `storage.ts#protect_clamp_lot` → `clampCondition:'protected'`; `observe.ts` exposes `clampDays`, `frostProtected`, `CLAMP_HOLD_EXCEEDED` | source-verified |
| Diesel 120¢/L +15¢ delivery; bulk 2%@500L, 5%@1000L | `machinery.ts#DIESEL_PRICE_CENTS_PER_L=120`, `FUEL_DELIVERY_FEE_CENTS_PER_L=15`, `deliveredFuelPriceCentsPerL`, `fuelBulkDiscountRate`, `dieselQuoteCentsPerL`, `fuelConsumptionPosting` | source-verified |
| 5 L reserve enforced by `machineFuelBurnL` | `FUEL_TANK_RESERVE_L=5`; `fuelBurnAgainstReserve` stops at the floor and returns `dry`; `machineFuelBurnL` computes burn with calibration/terrain/quality uplift | source-verified |
| Condition/service/weather scale 2.5 ac/h | `scheduler/index.ts:1109–1115` productive hours × `machineWorkRateFactor` × slip; `areaRateAcH` from catalog 2.5 (`registry-work-orders.ts:696–707`); cold/weather wear in Night pass | source-verified |
| Partial field stops at stored boundary | scheduler zone-strip commits + `advanceWorkOrder` with per-zone remainder; `headlandAcres`/`ZONE_ACRES_TOLERANCE` | source-verified |
| Empty tank queues refuel | `machinery-system.ts:413–420,511–517,588–600`: `fuelDraw.dry` → `pauseWorkOrder(..., 'machine refuel — tank dry')`; `refuelToolEntry` registered | source-verified |

## Complete loop trace

Exposed: `refuel_machine`, `store_root_crop`, `protect_clamp_lot`, work-order/scheduler tools all registered and provider-visible. ✅ Reachable: clamp structures and diesel input orders are catalog-priced; low fuel emits `FUEL_RESERVE_LOW`. ✅ Executed: work orders advance by `areaRateAcH × productive hours`; Night burn draws against reserve and pauses dry orders. ✅ Effective: inventory/fuel/cash/clamp state move; protected clamps avoid nightly frost loss. ✅ Observable: `lowFuelReserveObservation`, `usableFuelL`, clamp days and alerts published. ✅ Settled/durable: fuel/refuel and storage postings balanced; invariants checked. ✅ Repeatable: seeded, bounded. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `equipment.json:903` | no grain tank | committed-artifact |
| `storage-logistics.ts#storageCapacityAvailable`, `storage.ts#rootMoveResult` | clamp capacity math and weight limit | source-verified |
| `crop-quality.ts#rootHoldingDays/#rootHoldingWindowStatus` | 20-day 10–30 clamp window | source-verified + committed-artifact (`grain-handling.json:194`) |
| `machinery.ts#dieselQuoteCentsPerL/#deliveredFuelPriceCentsPerL/#fuelBurnAgainstReserve/#machineFuelBurnL/#FUEL_TANK_RESERVE_L` | diesel price/reserve math | source-verified |
| `machinery-system.ts:413–420,588–600` | dry-tank pause and refuel path | source-verified |
| `scheduler/index.ts:1109–1115`, `registry-work-orders.ts:696–707` | 2.5 ac/h conditioned rate | source-verified |

## Findings

- **BEET-AUD-02 (Medium)** — the acceptance-time full-clamp preflight is bushel-only; the weight-based clamp check exists on transfer but not at lift acceptance. See `findings-and-fixes.md`.
- No finding on diesel, reserve, partial-field or refuel paths; all are source-wired with specific rejection/recovery codes.
