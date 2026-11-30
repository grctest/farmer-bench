# Identity, hiring and discovery — flower cutting crew

**Verdict: Partially functional — hiring works generically but no flower-cutting specialty exists (F-02).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `hireMarketCandidate`/`hireWorker` in `labour-management.ts`; `manage_workforce`/`hire_worker` registry entries | one provider-visible entry each | source-verified |
| Reachable | cash + employed-worker predicates | hiring tools reachable in opening state | source-verified |
| Executed | `hireMarketCandidate` (`labour-management.ts:717`) creates `WorkerState` | wage/hours/fatigue/cert/PPE fields persisted | source-verified |
| Specialty | `WORKER_SPECIALTIES` (`workforce.ts:29-34`) | only milker/stockperson/machine_operator/spray_hand; no cutter (F-02) | source-verified |
| Caller forge | hired skill/wage from candidate, not caller | candidate-derived bounds live | source-verified |

## Trace

A hired hand is real working capacity with persisted state, but no specialty qualifies a cutter; a random hand is indistinguishable from a trained flower cutter. This is F-02 (High).

## How to fix

Add `flower_cutter` to `WORKER_SPECIALTIES` with a `minSkill` and a published qualification path.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
