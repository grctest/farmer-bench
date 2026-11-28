# Stage 7 — Profit — preventive herd-health farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `scoreFarmRun` / NAV | read-only scoring | scoring.ts:968 | no programme coverage factor | year boundary | nav breakdown | source-verified |
| `V6_PERSONA_LENSES` | harness artifact | lifecycle-drivers-environmental.ts:1589 | no health-programme lane | committed baseline | no full-vs-gap delta | committed-artifact |

## Complete trace

Scheduling, diagnostic and veterinary costs are posted and disease/quarantine outcomes affect sales, but no lane varies programme completeness. Technical care mechanics do not establish persona profitability. PHH-12 is raised here.

## Findings raised in this stage

- **PHH-12 (High, design) — no persona counterfactual.**
