# Stage 2 — Best and worst assignment and working conditions

**Gate:** best assignments are legal loads inside distance and weight limits with a rested driver; worst are a sub-skill driver, an out-of-exemption haul beyond 150 miles without a CDL, an overloaded truck, or a frost-season axle violation. Each gate must be enforced at haul binding by `cdlGateForHaul` and reject specifically, and queue wait and fuel reserve must be visible before the agent commits a load.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill ≥ 0.5 haul floor exists | `HAUL_MIN_SKILL = 0.5` (`src/farmbench/engine/scheduler/index.ts:200`); rechecked in `operatorQualifiedForOperation:374`, activation `registry-work-order-activation.ts:404-415` | source-verified |
| CDL/exemption gate is engine-side | `cdlGateForHaul` (`src/farmbench/engine/task-assignments.ts:311-342`) delegates to `evaluateWorkSafety` `truck_transport` with `cdlRequired` derived from `haulWithinCdlExemption` | source-verified |
| Exemption radius 150 mi, caller cannot widen | `FARM_CDL_EXEMPT_MILES = 150` (`task-assignments.ts:210`); activation ignores caller `distanceKm` (`registry-work-order-activation.ts:541-575`); hire echoes `cdlExemptMiles` as ignored (`labor.ts:580-583`); seam bounded ≤149 (`invariants-foundation.ts:30,479`) | source-verified |
| Caller cannot forge CDL | certifications rejected at hire (`labor.ts:499-515`); earned only via seeded `attemptCertification` (`workforce.ts:1032-1176`) | source-verified |
| Payload 25 short tons, catalog-backed | `TRUCK_PAYLOAD_SHORT_TONS = 25` (`src/farmbench/engine/elevator.ts:30`), used in `haulLoadGate` (`crop-haul.ts:408-417`) and `truckCapacityBu` (`:81-88`) | source-verified |
| GVW 80,000 lb and frost axle 15,000 lb | `CALIBRATED_MACHINERY` (`calibrated-livestock.ts:663-673`), `axleLimitLb` months 2-4 (`:699-713`); enforced in `haulLoadGate` (`crop-haul.ts:419-448`) and `haulComplianceVerdict` (`scheduler/index.ts:445-473`) | source-verified |
| Every crop weighed at 56 lb/bu | `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`elevator.ts:40`) applied in `haulLoadGate:410,419`, `haulComplianceVerdict:445`, activation axle check `registry-work-order-activation.ts:588,592`; a per-crop table exists but is unused here → **LOG-01** | source-verified |
| CDL gate unreachable in normal play | max recorded haul distance 42 km ≈ 26 mi (`task-assignments.ts:276-289`) ≪ 150 mi; no agent-settable distance → **LOG-02** | source-verified |
| Specialty/skill gate stronger than advertised | `SPECIALTY_FOR_OPERATION.haul = 'machine_operator'` and `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`scheduler/index.ts:248-269`, `workforce.ts:39-45`); a 0.5-skill logistics driver cannot bind → **LOG-04** | source-verified |
| Queue wait and fuel visible before commit | `get_elevator_matrix` publishes `queueWaitHours`/`queueIdleCostCents` (`logistics.ts:880-924`); `haul_load` result reports both (`logistics.ts:1279-1280`); usable fuel in observation (`observe-views.ts:4644-4647`) | source-verified |
| Queue wait is not driver time | queue hours only price an idle fee at `sell_spot`/`settle_elevator` (`markets-tool-sell-spot.ts:826-849`, `logistics.ts:1965-1985`), never in `updateWorkerDay` → **LOG-03** | source-verified |

## Complete trace

- **Public tool/action + schema:** `create_work_order`/`haul_load` (op `haul`, `kind:'haul_grain'` with `bushels`, `dest`, `lotId`); `activate_work_order`/`start_work_order`; `get_elevator_matrix`; `get_action_capacity`.
- **Registration/availability:** scheduler and logistics domains; `operatorId` defaults to `W-owner` in `haul_load` (`logistics.ts:1179-1182`).
- **Handler:** `activateOperationWorkOrder` runs skill (`404-415`), specialty/qualification (`460-489`), CDL (`533-577`), axle (`582-609`), GVW/payload (`613-630`), fuel pre-flight (`961-996`); `haulLoadGate` runs before an order exists (`logistics.ts:1127-1133`).
- **Engine mutation:** `workOrders` gains/binds a haul order; `scheduled` delivery item consumed only after successful creation; freight posted once.
- **Scheduler/Night caller:** `runScheduler` rechecks operator qualification each tick and pauses on loss (`scheduler/index.ts:896-962`).
- **Persisted state & invariants:** order `effectData.bushels/dest`, machineId, operatorId persist; worker seam hours/fuel persist.
- **Observation/alert:** coded `PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT`/`AXLE_FROST_LIMIT`, `REGULATORY_BLOCK`, `INSUFFICIENT_SKILL`, `FUEL_RESERVE_INSUFFICIENT`.
- **Ledger/NAV settlement:** freight debits `marketing`/credits `cash` (`logistics.ts:1230-1246`); queue idle debited at sale.
- **Exact symbols:** `HAUL_MIN_SKILL`, `cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES`, `haulDistanceKmForDest`, `haulLoadGate`, `haulComplianceVerdict`, `TRUCK_PAYLOAD_SHORT_TONS`, `axleLimitLb`, `DEFAULT_BUSHEL_WEIGHT_LB`, `SPECIALTY_FOR_OPERATION`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The gate structure is real and engine-side, but LOG-01 (56 lb/bu for all crops), LOG-02 (CDL never required), LOG-03 (queue not driver time) and LOG-04 (0.6 specialty gate contradicts the advertised 0.5) all remain open.
