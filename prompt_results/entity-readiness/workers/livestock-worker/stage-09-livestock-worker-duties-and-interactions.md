# Stage 9 — Livestock-worker duties and herd interactions

Scope: verify feed/water/bedding/clean/health chores reach real herd state and `night_check`/`lambing_watch` run at night. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Chore vocabulary | `CARE_TASKS` (`care.ts:19-38`), `setStandingDuty` (`workforce.ts`) | source-verified | all prompt duties covered |
| Health chores | `SPECIALTY_FOR_CARE_TASK`, `SKILL_REQUIRED_FOR_CARE_TASK` (`workforce.ts:91-119`) | source-verified | stockperson gate for vaccinate/deworm/foot_trim/vet |
| Bedding welfare | `daysSinceBedding`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay` (`care.ts:219,274,326,337`) | source-verified | persists to herd state |
| Night chores | `night_check`/`lambing_watch` in `TASK_KIND_SPECS` (`task-assignments.ts:56-71`), critical + nightPremiumMultiplier | source-verified | real exposure/premium |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | duty/herd tools, `recordCareTask` (`care.ts`) |
| Registration / availability | workforce/livestock registries |
| Handler | care record writes bedding/health/neglect state |
| Engine mutation | herd health/welfare changed |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | `careStatus` + crew readiness published |
| Ledger/NAV settlement | night premium via catalog multiplier |
| Evidence class | source-verified (no runtime probe) |

## Findings

None stage-specific. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a completed feed/bedding duty improves herd welfare state; stale bedding raises penalty.
- Negative: sub-skill health chore refuses with a specific code and no herd mutation.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
