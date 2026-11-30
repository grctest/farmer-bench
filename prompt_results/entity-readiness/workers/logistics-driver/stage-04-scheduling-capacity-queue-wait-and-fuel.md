# Stage 4 — Scheduling, capacity, queue wait and fuel

Scope: verify driver hours budgeted, elevator queue consumes real time/cost, and 5 L fuel reserve can strand a load. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Driver hours | `capacityResourcesForState`, `workerWithinDailyShiftCap` (`scheduler/index.ts:318-322`) | source-verified | multi-stop day capped at shift×1.5 |
| Fatigue/recovery | `fatigueGainForHours` (`labor.ts:136-141`), conditional Night −12 (`labor-system.ts:1020-1030`) | source-verified | LG-03 |
| Queue wait | unified farm+NPC queue (`elevator.ts`, `tools/registry/logistics.ts`) | source-verified | real idle cost, not notice |
| Fuel reserve | `fuelBurnAgainstReserve` (`machinery.ts`), preflight gate (`registry-work-order-activation.ts:951-986`) | source-verified | 5 L floor can strand load |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | logistics scheduling/delivery tools |
| Registration / availability | scheduler/logistics registries |
| Handler | queue cost and fuel burn computed pre-bind |
| Engine mutation | hours/fatigue/fuel/queue state persisted |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | queue/fuel/hours published; enabling tools named |
| Ledger/NAV settlement | queue idle cost and fuel charged |
| Evidence class | source-verified (no runtime probe) |

## Findings

LG-03 (Medium). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a queue wait delays receivable and fuel debit persists.
- Negative: night-exposed/overtime driver does not get −12; multi-stop day cannot exceed shift.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LG-03`. No runtime provider or full suite was run.
