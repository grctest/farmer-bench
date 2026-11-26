# Stage 5 — Operation, capacity, buffers and refuel

**Verdict: Partially functional.** Work-order capacity, operator hours, bulk fuel pricing and the 5 L reserve are live; the 3.7 m catalog width is not the source of field capacity, and the tractor-drawn plow can be given a phantom 100 L tank by `refuel`.

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Field capacity from 3.7 m width / 150 hp draft governs acres/day | `catalog/data/equipment.json:309`; `registry-work-orders.ts:316-320` (`implementWidthM` default 6, `speedKmh` default 6); `physics.ts#planOperation:33-101` | source-verified | Effective | **Fail** (caller-controlled) |
| 3.7 m width has any live consumer | `activation.ts:876-879` (transport width only) | source-verified | Effective | Partial |
| 8 kph travel + 0.5 h attach charged | `machinery.ts#SWITCH_TRAVEL_KMH:436`, `#ATTACH_SWITCH_HOURS:431`; `machinery-configure.ts:366-390` | source-verified | Effective | **Fail (CP12-009)** |
| Tractor diesel at 120¢/L + 15¢/L delivery, 2%/5% bulk tiers, 5 L reserve | `fuel-pricing.ts:4-23`; `machinery.ts#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912`; `scheduler/index.ts#deliveredFuelPriceCentsPerL:1204` | source-verified | Settled | Pass |
| No phantom plow fuel | `machinery-system.ts#fuelCapacityFor:407-413`; `machinery-logistics.ts#catalogFuelCapacity:506-528`, `#defaultFuelCapacityL:953-968` | source-verified | Effective | **Fail (CP12-010)** |
| Non-trafficable field queues job without consuming fuel | `scheduler/index.ts:549-565` (pause before `postWorkOrderCosts`); `work-orders.ts` pause path | source-verified | Executed | Pass |
| `machineFuelBurnL` applies calibration + terrain uplift | `machinery.ts#machineFuelBurnL:971-995`; `machinery-system.ts:446-454` | source-verified | Effective | Pass |
| `dieselQuoteCentsPerL` shared with input/refuel paths | `machinery.ts#dieselQuoteCentsPerL:843-874`; `machinery-logistics.ts:217-225` | source-verified | Effective | Pass |

## Full trace

- **Public tool/action + schema.** `start_work_order` admits `implementWidthM`, `speedKmh`, `acres`, `zones`, `cellM`, `trafficOverride` (`input-schema-fallbacks.json` key `start_work_order`); `refuel` admits `machineId`, `litres`, `source`, `grade` (key `refuel`); `configure_machine` admits `implementWeightKg`, `ballastKg`, `tyrePressureKpa`.
- **Registration/availability predicate.** `refuelToolEntry` order 73 and `configureMachineToolEntry` order 47.5 in `machineryToolEntries` (`machinery.ts:182,841`); machinery domain, M/A/E, dry-run capable.
- **Dispatcher path.** Standard; `litres` must be a safe positive integer (`machinery-logistics.ts:194-197`).
- **Handler.** `createOperationWorkOrder` uses `numberArg(input,'implementWidthM',6)` and `numberArg(input,'speedKmh',6)` (`:316-320`) and `planForZoneRequest` (`:321-326`); `refuel` prices via `dieselQuoteCentsPerL`, checks tank capacity, schedules next-morning yard delivery for shortfall (`machinery-logistics.ts:191-...`); `configure_machine` returns 0.5 h switch but only adds distance.
- **Engine mutation.** `planOperation`/`planZoneOperation` (`physics.ts:33-160`) compute `passes`, `areaRateAcH`, `timeHours`; `createWorkOrder` stores `areaRateAcH` (`work-orders.ts#createWorkOrder:445`); scheduler computes productive hours with `machineWorkRateFactor` (`scheduler/index.ts:598-620`) and posts fuel via `postWorkOrderCosts` (`:1212-1254`). `fuelBurnAgainstReserve` keeps 5 L unreachable and marks `dry`/`lowReserve` (`machinery.ts:912-932`); `createMachinerySystem` pauses dry orders (`machinery-system.ts:276-289`).
- **Scheduler/Night caller.** `deliverDueFuel` receives scheduled yard deliveries each morning (`machinery-system.ts:535-612`); `applyDeliveryNotices` at Night (`:313`).
- **Persisted state + invariants.** `workOrders[].plan`, `areaRateAcH`, `lastProgressHours`, `totalDistanceKm`; `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `lowReserve` notices; invariants guard non-negative integers and ledger balance.
- **Observation/alert.** `get_machinery_status` exposes tank litres, reserve, usable litres, `lowFuelReserve`, `inFuelRegime`, `setupHint` (`machinery.ts:260-275`); alerts `FUEL_RESERVE_LOW` / `FUEL_DELIVERED` and `refuel` enabling tool (`observe-alerts.ts:928`).
- **Ledger/NAV settlement.** Pump/yard refuel posts `fuel_expense`/`cash` or `fuel_expense`/`inventory` (`machinery-logistics.ts:274-290,398-...`); bulk discounts applied by `fuelDeliveryCostCents` (`fuel-pricing.ts:30-42`); work fuel posted once by `postWorkOrderCosts` with supply-shock multiplier but no caller price.
- **Evidence class:** source-verified; no runtime probe.

## Gaps carried forward
CP12-009, CP12-010, plus the unnamed catalog-width-to-capacity gap (covered by CP12-003/004 family). See `findings-and-fixes.md`.
