# Crew configuration — large-crew multi-foreman farmer

**Verdict: Fully functional for technical configuration — economics unproven (CRE-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_workforce` roster/spend_limit/specialty/certify/gaps/run_round, `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `buy_ppe` | registries live | source-verified |
| Skill | `setWorkerSpecialty`, `attemptCertification`, `workerSkillFactor` (`workforce.ts`) | live | source-verified |
| Authority | `setSpendLimit`, `setStandingDuty:296`, `advanceStandingDuties:635` | live Night caller | source-verified |
| Performance | `worker-performance.ts` scores, conduct (`runner/conduct.ts`) | live | source-verified |
| Economics | no crew ROI band | CRE-01 | committed-artifact |

## Trace

Skill floors, paid exams, spend authority, standing-duty execution, safety coverage and roster gaps are live. No profitability claim (CRE-01).

## How to fix

Add crew ROI drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRE-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
