# Stage 2 — Best/worst assignments and working conditions

Scope: verify specialty/skill gating for health-sensitive chores, bedding-age welfare and night-work exposure. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Specialty gate | `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:104-119`) | source-verified | vaccinate/deworm/foot_trim/vet/inspect/shear → stockperson |
| Skill floors | `SKILL_REQUIRED_FOR_CARE_TASK` (`workforce.ts:91-102`) | source-verified | health tasks 0.5, general care 0.3 |
| Bedding welfare | `daysSinceBedding`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay` (`care.ts:219,274,326,337`) | source-verified >7 days creates real welfare state, not just notice |
| Night-work exposure | +5/night chore, −12 recovery conditional (`labor-system.ts:1020-1030`) | source-verified | LW-03 |
| Fatigue | `fatigueGainForHours` (`labor.ts:136-141`), `workerAvailable` | source-verified | live |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, duty tools (`tools/registry/workforce.ts`) |
| Registration / availability | single entries; gates state-derived |
| Handler | specialty/skill check → care-state mutation |
| Engine mutation | `care.ts` writes bedding/health/neglect state |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | `careStatus` published; enabling tools named |
| Ledger/NAV settlement | chore hours feed wage accrual |
| Evidence class | source-verified (no runtime probe) |

## Findings

LW-03 (Medium, partially fixed). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: stockperson at skill ≥0.5 binds vaccinate; bedding >7 days raises welfare penalty.
- Negative: sub-skill hand cannot bind health-sensitive care; night-exposed hand does not get −12.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LW-03`. No runtime provider or full suite was run.
