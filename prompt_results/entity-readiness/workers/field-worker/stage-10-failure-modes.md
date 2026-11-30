# Stage 10 — Failure modes

Scope: verify sub-skill, vague overrun, ramp shortfall, fatigue, no-show/injury/quit and lost soil test fail safely. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill/no-show gates | `TASK_KIND_SPECS` (`task-assignments.ts:55`), `noShowProbFor`, `FIELD_WORK_MIN_SKILL` | source-verified | specific rejection codes |
| Injury/quit | `rollInjury` (`labor-system.ts:184`), `resignationRisk` (`crew-morale.ts`), `resignedDay` | source-verified | availability removed |
| Wage guard | `tools/registry/labor.ts:431-469` | source-verified | out-of-band refused only with catalog (FW-01) |
| Soil test persistence | `field.soilTests`, `soilTestResultAvailable` | source-verified | record survives worker quit |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | chore/work-order/soil-test tools |
| Registration / availability | public args + persisted state |
| Handler | guards precede mutation; rejection leaves cash/state unchanged |
| Engine mutation | queued work recoverable; no phantom completion |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | specific codes; alerts name enabling tools |
| Ledger/NAV settlement | no cash mint on rejection |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-01 (Low); runtime non-destructiveness unprobed (FW-07). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: an injured field hand's work stays queued and is reassigned.
- Negative: sub-skill binding and out-of-band wage reject without consuming hours or cash.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-01`, `FW-07`. No runtime provider or full suite was run.
