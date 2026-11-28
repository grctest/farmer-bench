# Stage 6 — Coverage — preventive herd-health farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `healthProgrammeCoverage` / `programmeCoveragePct` | engine | livestock-health.ts / livestock-disease.ts | farm-wide and per-herd coverage computed from persisted tasks/doses | live disease-introduction caller applies coverage multiplier | quarantine/sale gates observable | source-verified |

## Complete trace

Both coverage views are computed from persisted programme records; `advanceHerdDisease` consumes vaccination coverage and creates quarantine. `programmeCoveragePct` is an infection-risk input, not a sale permission: `livestockSaleGate` and `checkLivestockSaleAllowed` enforce disease/withdrawal truth. No coverage-as-permission defect.
