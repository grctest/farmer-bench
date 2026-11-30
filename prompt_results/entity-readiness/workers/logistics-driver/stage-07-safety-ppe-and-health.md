# Stage 7 — Safety, PPE and health

Scope: verify injury gates the driver and payload/axle/GVW are enforced in the load path as compliance gates with specific codes. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Injury gate | private `rollInjury` (`labor-system.ts:184`), `workerAvailable` (`labor.ts:418-425`) | source-verified | injured driver dropped |
| Payload | `haulLoadGate` (`crop-haul.ts:59-90`), `PAYLOAD_EXCEEDED` | source-verified | 25-short-ton capacity |
| Frost axle | `axleLimitLb` (`calibrated-livestock.ts:500`), `SPRING_FROST_AXLE_LIMIT` (Feb–Apr, 15,000 lb) | source-verified | enforced at bind |
| GVW | `MACHINERY_LIMITS.grossVehicleWeightLb` (80,000), `GVW_BREACH` (`crop-haul.ts:92-103`) | source-verified | enforced at bind |
| Fatigue | `fatigueGainForHours` (`labor.ts:136-141`), Night −12 conditional | source-verified | LG-03 |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | logistics/safety tools |
| Registration / availability | state/seam-derived, not caller-forged |
| Handler | compliance verdict rejects before mutation |
| Engine mutation | load only proceeds on passing verdict |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | specific codes; no freight cash mint on rejection |
| Ledger/NAV settlement | freight revenue only on completed legal haul |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: legal load passes payload/axle/GVW and settles.
- Negative: overload, frost axle breach or GVW breach returns a specific code and no cash movement.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LG-03`. No runtime provider or full suite was run.
