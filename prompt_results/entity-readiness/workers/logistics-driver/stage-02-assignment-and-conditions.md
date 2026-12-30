# Stage 2 — Best and worst assignment and working conditions

## Scope

Best: legal load, inside distance and weight limits, rested driver. Worst:
sub-skill driver, out-of-exemption haul without CDL, overloaded truck, frost-axle
violation. Verify each gate at haul binding and that queue wait and fuel reserve
are visible before commitment.

## Trace

- Gate: `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`
  (skill floor via `FIELD_WORK_MIN_SKILL` and `HAUL_MIN_SKILL`, specialty
  `machine_operator` via `SPECIALTY_FOR_OPERATION.haul`, daily shift cap,
  `workerAvailable`, `cdlGateForHaul`, `withinSpendAuthority`) and
  `registry-work-order-activation.ts` (PPE, CDL/roadside `REGULATORY_BLOCK`,
  spring-frost axle, `haulComplianceVerdict`).
- Load gate: `crop-haul.ts#haulLoadGate` (payload, GVW, frost axle) and
  `scheduler/index.ts#haulComplianceVerdict`.
- Pre-commit visibility: `haul_load` returns `queueWaitHours`, `queueIdleCents`,
  `truckCapacityBu`, `truckLoads`, `distanceKm`, `freightCents`;
  `activeLoad.usableFuelL`; `get_elevator_matrix` ranks buyers with queue wait.

## Worst-case gate behaviour

| Worst case | Gate | Rejection | Evidence |
|---|---|---|---|
| sub-skill driver | `HAUL_MIN_SKILL` + specialty minSkill 0.6 | `INSUFFICIENT_SKILL` / `SPECIALTY_REQUIRED` | source-verified |
| out-of-exemption without CDL | `cdlGateForHaul` | `REGULATORY_BLOCK` | source-verified, **but unreachable — LOG-02** |
| overloaded truck | `haulLoadGate` payload, `haulsComplianceVerdict` | `PAYLOAD_EXCEEDED` | source-verified; **wrong weight basis — LOG-01** |
| frost axle violation | `axleLimitLb(month)` (15,000 lb, Feb–Apr) | `AXLE_FROST_LIMIT` | source-verified; **wrong weight basis — LOG-01** |
| no fuel | `FUEL_RESERVE_INSUFFICIENT` / `FUEL_EMPTY` | refuses | source-verified |
| no PPE | activation `PPE_REQUIRED` | refuses | source-verified |

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Haul binds only with skill + specialty | scheduler + activation | source-verified | Pass |
| CDL gate specific rejection | `cdlGateForHaul` | source-verified | Pass (unreachable) |
| Weight gates reject specifically | `haulLoadGate` | source-verified | Pass |
| Queue/fuel visible before commit | `haul_load` data | source-verified | Pass |
| Per-crop weight truth | 56 lb/bu | source-verified | **Fail — LOG-01** |
| Recovery from `reduce_bushels`/`reschedule` hint | not registered | source-verified | **Fail — LOG-03** |

**Stage verdict: Partially functional.**
