# Stage 3 - Diagnostics

Persona runs diagnostics with noisy results. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `run_herd_diagnostic kind=... operatorSkill=...` | `src/farmbench/tools/registry/herd-health.ts:51-132` -> `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (`211-413`) | M/A/E; paid; caller skill ignored |
| Operator skill | `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` (`125-135`) | owner 1.0, hired hand's skill |
| Diagnostics | `HEALTH_TASKS` (`24-56`): preg_check, lameness_score, fec, scc | minSkill 0.5-0.6 |
| Result persistence | `HealthTaskRecord.result` (`275-281`) | read by `get_herd_health_status` |
| SCC consumer | `290-315` (mastitis treatment, herd SCC) | real effect |
| FEC consumer | `derivedFec` (`registry/herd-work.ts:25-76`) | drench precheck |
| Coverage risk | `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` (`248-252`) | only coverage, not results |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | task id via `task` survives schema narrowing | pass | `herd-health.ts:64-66` | source-verified |
| Reachable | task must be scheduled; due unless early; cash; skill; vet-assistant cert for vaccinate/preg_check when a hired hand is named | pass | `231-262`, `herd-health.ts:69-108` | source-verified |
| Authority | caller `operatorSkill` ignored and echoed; skill derived from state | pass (PHH-4 resolved) | `herd-health.ts:91-93` | source-verified |
| Executed | seeded draw on `health.treatment`, result recorded, care task stamped, vet account charged | pass | `263-380` | source-verified |
| Effective | SCC result raises herd SCC and can trigger mastitis treatment with withdrawal | pass | `290-315` | source-verified |
| Effective | FEC result feeds the drench decision | pass | `derivedFec` (`herd-work.ts:53-75`) | source-verified |
| Effective | preg_check result drives pregnancy/breeding/sale | **fail** - the stored `result` is a random 0..1 with no consumer; the husbandry `pregnancy_check` is a separate priced authority that records bred status | `270-281`; no reader outside `get_herd_health_status` | source-verified |
| Effective | lameness_score drives treatment/cull | **fail** - result stored only; `cullClassForHerd` reads herd lameness/health, not the score | `1495-...` | source-verified |
| Effective | repeats are gated | pass through `taskIsDue`, except after reschedule (PHH-17) | `245-259` | source-verified |
| Recoverable | early runs | not reachable: `allowEarly` is not declared in any schema/arg table (PHH-19, Low) | `246`, `herd-health.ts:104` | source-verified |
| Settled | one balanced veterinary/cash posting per successful run | pass | `364-380` | source-verified |
| Observable | result, mastitis, SCC, vaccine efficacy returned and stored | pass | `403-411` | source-verified |

## Trace

1. **Handler.** Resolves herd and kind; resolves the named worker (must be available and a stockperson) else the owner; `skill = routineOperatorSkill(state, operatorId)`; seed from the tool context; passes `certifications` only for a named worker; `allowEarly` only if the arg is literally true.
2. **Engine gates.** Unknown herd/task, skill below the task floor, vet-assistant cert required for vaccinate/preg_check when certifications are supplied, task must exist, due unless early, cash.
3. **Draw.** `phase = rngPhaseCoordinate(year,'night','health', herd:kind)`; `draw = uniform(seed,'health.treatment',day,phase,0)`. Diagnostic result = `round(draw*100)/100`; vaccination result = 0.85-success.
4. **SCC branch.** Measured SCC `80 + result*420`, mastitis when above the threshold, `mastitisSccUplift` and a recorded treatment with a milk-discard withdrawal.
5. **Vaccination branch.** Materializes the herd-work seam if absent, reads `vaccineEfficacy`, rolls the cold chain on the `vaccine` coordinate, and on effectiveness calls `vaccinateHerd(herd, pathogen, clock, efficacy)`.
6. **Care and ledger.** `recordCareTask` stamps the mapped care task (inspect/foot_trim/deworm/vaccinate), then the veterinary debit posts with cash recomputed from the ledger.
7. **Persistence.** The updated `HealthTaskRecord` (status complete, lastDone, result) is written on the herd programme; `get_herd_health_status` reads it back.

## Notes

- The diagnostic result is a uniform draw unrelated to herd state: a perfectly healthy herd can score 0.99 and a sick one 0.01. For SCC that randomness becomes a mastitis treatment; for the others it is inert.
- `preg_check` here costs 1,800c and produces a number; `manage_livestock action=pregnancy_check` costs 1,500c and writes a health-task record plus bred status. Two pregnancy authorities with different prices and outputs.
