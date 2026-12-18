# Stage 7 — Safety, PPE and health

**Gate:** `rollInjury` can injure the driver and `workerAvailable` gates out injured drivers; the 25-short-ton payload, 15,000 lb frost axle limit (Feb–Apr) and 80,000 lb GVW are enforced in the load path as safety/compliance gates, not merely displayed; a violation rejects the haul with a specific code rather than crashing or minting freight revenue.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `rollInjury` live | private `rollInjury` (`src/farmbench/engine/labor-system.ts:245-309`) called at `:828`; seeded `labor` stream, PPE/cert/fatigue/heat factors | source-verified |
| Injury gates availability | `workerAvailable` (`labor.ts:499-510`) requires `injury === undefined && illness === undefined`; scheduler pauses active orders on injury/illness (`scheduler/index.ts:861-867`) | source-verified |
| PPE reduces injury | `ppeHazardFactor` read by `rollInjury` (`labor-system.ts:262,287`) and the activation PPE gate (`registry-work-order-activation.ts:490-532`) | source-verified |
| Payload 25 t enforced | `haulLoadGate` `PAYLOAD_EXCEEDED` (`crop-haul.ts:408-417`), `TRUCK_PAYLOAD_SHORT_TONS = 25` (`elevator.ts:30`) | source-verified |
| GVW 80,000 lb enforced | `GVW_BREACH` in `haulLoadGate` (`crop-haul.ts:419-431`) and `haulComplianceVerdict` (`scheduler/index.ts:447-457`) | source-verified |
| Frost axle 15,000 lb Feb–Apr enforced | `axleLimitLb` (`calibrated-livestock.ts:699-713`); `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT` (`crop-haul.ts:432-449`, `scheduler/index.ts:458-473`) | source-verified |
| No tare in GVW; clamp before axle | `grossLb = ceil(bushels*56)` with no truck tare (`scheduler/index.ts:445`); activation clamps `loadBu = min(bushels, truckCapacityBu())` before the axle check (`registry-work-order-activation.ts:586-589`) → **LOG-05** | source-verified |
| Weight gates use wrong per-crop weight | `DEFAULT_BUSHEL_WEIGHT_LB = 56` for all crops → a 60 lb/bu wheat load is under-weighed by ~7% and can pass GVW/axle while overloaded → **LOG-01** | source-verified |
| No freight minted on violation | gate returns before order creation (`logistics.ts:1127-1133`); activation failure returns pre-post ledger (`logistics.ts:1198-1228`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `haul_load`, `activate_work_order`, `buy_ppe` (enabling tool), `rest_until_fit`, `get_safety_status`.
- **Registration/availability:** logistics/scheduler/labor domains.
- **Handler:** `haulLoadGate`, `operatorQualifiedForOperation`, `activateOperationWorkOrder` PPE/safety gates, `rollInjury`.
- **Engine mutation:** load gate verdict before slot; worker `injury` with `daysRemaining`; notice `WORKER_INJURY`.
- **Scheduler/Night caller:** Night `createLaborSystem` injury roll and comp claim; per-tick scheduler pauses orders on injury/illness/fatigue.
- **Persisted state & invariants:** `WorkerInjuryState` on `WorkerState`; injury bounds checked in worker seam invariants; order `paused_operator` reason persists.
- **Observation/alert:** specific codes `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`, `AXLE_FROST_LIMIT`, `PPE_REQUIRED`; `blockedHauls` with decoded codes and `enablingTool`.
- **Ledger/NAV settlement:** comp claim posts to `insurance`/`cash`; no freight posted on a gate rejection.
- **Exact symbols:** `rollInjury`, `workerAvailable`, `ppeHazardFactor`, `haulLoadGate`, `MACHINERY_LIMITS.grossVehicleWeightLb`, `axleLimitLb`, `TRUCK_PAYLOAD_SHORT_TONS`.
- **Evidence class:** source-verified.

## Assessment

**Pass with caveat.** The safety/compliance gates are live and fail specifically without crashing or minting cash, but LOG-01 (56 lb/bu for every crop) and LOG-05 (no tare; clamp before axle) remain open.
