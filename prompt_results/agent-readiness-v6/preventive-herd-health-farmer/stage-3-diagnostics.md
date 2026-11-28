# Stage 3 — Diagnostics — preventive herd-health farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `run_herd_diagnostic kind=... operatorSkill=...` | kind, operator, herd | herdHealthToolEntries | `routineOperatorSkill` replaces caller skill; `runHealthDiagnostic` charges veterinary account and persists noisy results | Night disease pass consumes some results | repeat calls return stored result | source-verified |

## Complete trace

Skill authority is state-derived and costs are charged once with persisted noisy results. Several outputs (pregnancy, lameness, FEC, SCC) are advisory: they do not drive a production, treatment or sale decision in current source, though health-coverage risk is consumed by disease. The advisory boundary is honest but caps the persona's edge; PHH-11 adds the missing care stamp.

## Findings raised in this stage

- **PHH-11 (Low) — no care-ledger stamp from programme tasks.**
