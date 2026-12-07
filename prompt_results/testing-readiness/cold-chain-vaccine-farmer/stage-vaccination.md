# Stage: vaccination roll and record

Traces a vaccination from the cold-chain roll to the persisted vaccination record.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `run_herd_diagnostic` with `kind: "vaccinate"` (`herd-health.ts:54-133`). | source-verified |
| Reachable | Yes | Requires a scheduled `vaccinate` task, skill `>= 0.4`, due date, cash `2500` (`herd-health-programme.ts:231-262`, `HEALTH_TASKS` `24-56`). | source-verified |
| Executed | Yes | `runHealthDiagnostic` (`herd-health-programme.ts:211-413`). | source-verified |
| Effective | Yes | Vaccination written only when `coldChainRoll < efficacy` (`herd-health-programme.ts:333-355`). | source-verified |
| Observable / recoverable | No | Status tool omits efficacy/effective/records (see diagnostic stage). | source-verified |
| Settled / durable | Yes | `vaccinations` bounded to five, one year expiry (`livestock-disease.ts:361-389`). | source-verified |
| Repeatable / economical | Yes | `VACCINATION_MIN_INTERVAL_DAYS` 30-day guard (`livestock-disease.ts`). | source-verified |

## Trace

- **Handler:** `runHealthDiagnostic` (`herd-health-programme.ts:211-413`).
- **Cold-chain roll:** `uniform(seed, 'health.treatment', day, rngPhaseCoordinate(year,'night','vaccine', herdId:kind))` (`herd-health-programme.ts:334-345`).
- **Efficacy source:** `vaccineEfficacy(nextState)` from persisted herd-work (`herd-health-programme.ts:333`).
- **Engine mutation:** `vaccinateHerd(updatedHerd, pathogen, clock, efficacy)` only when effective (`herd-health-programme.ts:348-355`; `livestock-disease.ts:361-389`).
- **Persisted state:** `HerdState.vaccinations` (`herd-state.ts:280-281`); each record carries the efficacy used (`livestock-disease.ts:377-388`).
- **Invariants:** none validate `vaccinations` (only `herd-state.ts` declares the field).
- **Downstream consumer:** `vaccinationCoverageFor` counts live, unexpired, effective doses (`livestock-disease.ts:97-123`).

## Result

A failed roll leaves **no** vaccination record and no coverage: the branch `if (effective)` guards `vaccinateHerd`. Coverage is always *derived* from records by `vaccinationCoverageFor`, so a claimed coverage without a record cannot exist in the disease calculation. **Stage fully functional for the failed-roll/no-record property.**

The weaker point is that the task record itself is still marked `complete` regardless of the roll (`herd-health-programme.ts:275-288`), so the *programme* view claims the dose was done even when no vaccine record was written.
