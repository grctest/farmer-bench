# Gate 2 — Reachable (refreshed)

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| HAUL_MIN_SKILL = 0.5 | `scheduler/index.ts:200,374`; activation `registry-work-order-activation.ts:404-415` | source-verified |
| CDL/exemption gate engine-side | `cdlGateForHaul` (`task-assignments.ts:311-342`), `FARM_CDL_EXEMPT_MILES = 150` (`:210`) | source-verified |
| Driver cannot forge distance/CDL | caller `distanceKm` ignored (`registry-work-order-activation.ts:541-575`); certs earned only (`labor.ts:499-515`, `workforce.ts:1032`) | source-verified |
| Payload/GVW/frost gates | `haulLoadGate` (`crop-haul.ts:387-455`), `axleLimitLb` (`calibrated-livestock.ts:699-713`) | source-verified |
| CDL unreachable in normal play | max distance 42 km ≪ 150 mi → LOG-02 | source-verified |
| Real gate is 0.6 machine_operator specialty | `SPECIALTY_FOR_OPERATION.haul`, `WORKER_SPECIALTIES` 0.6 → LOG-04 | source-verified |
| 56 lb/bu for all crops | `DEFAULT_BUSHEL_WEIGHT_LB` → LOG-01 | source-verified |

## Trace

- Tool: `create_work_order`/`haul_load`, `activate_work_order`; Handler: `operatorQualifiedForOperation`, `cdlGateForHaul`, `haulLoadGate`; Mutation: bound haul order; Symbols: `HAUL_MIN_SKILL`, `cdlGateForHaul`, `FARM_CDL_EXEMPT_MILES`, `TRUCK_PAYLOAD_SHORT_TONS`; Class: source-verified.

## Assessment

**Partial.** LOG-01, LOG-02, LOG-04 remain open. See [stage-02](stage-02-assignment-and-conditions.md) and [stage-03](stage-03-skills-certifications-training.md).
