# Stage 2 — Best/worst assignment and working conditions

Scope: verify CDL/exemption, payload, frost axle and GVW gates at binding with specific codes, and queue/fuel visibility. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill + CDL gate | `cdlGateForHaul` (`task-assignments.ts:302`), `HAUL_MIN_SKILL = 0.5` (`labour-ramp.ts:13`), `FARM_CDL_EXEMPT_MILES = 150` (`:202`) | source-verified | enforced in `scheduler/index.ts:296,387` |
| Payload/axle/GVW | `haulLoadGate` (`crop-haul.ts:59-124`), `haulComplianceVerdict` (`scheduler/index.ts:403-496`), `axleLimitLb` (`calibrated-livestock.ts:500`) | source-verified | `PAYLOAD_EXCEEDED`, `SPRING_FROST_AXLE_LIMIT`, `GVW_BREACH` |
| Queue wait | unified farm+NPC queue (`elevator.ts`, `tools/registry/logistics.ts`) | source-verified | real time/cost |
| Fuel reserve | `FUEL_TANK_RESERVE_L`, preflight gate (`registry-work-order-activation.ts:951-986`) | source-verified | `FUEL_RESERVE_INSUFFICIENT` before binding |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | logistics work-order/delivery tools (`tools/registry/logistics.ts`) |
| Registration / availability | single entries; gates state-derived |
| Handler | dispatcher → `operatorQualifiedForOperation` + haul compliance → bind/reject |
| Engine mutation | inventory/queue/fuel state changes only on qualified load |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | queue/fuel/load readouts; enabling tools named |
| Ledger/NAV settlement | freight/shrink through sale path |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: rested certified driver binds a legal load inside 150 miles with fuel reserve.
- Negative: out-of-exemption haul, overload, frost axle breach or empty reserve rejects specifically.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
