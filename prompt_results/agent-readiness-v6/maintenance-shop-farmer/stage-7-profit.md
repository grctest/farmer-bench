# Stage 7 — Profit — maintenance-shop farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `scoreFarmRun` / NAV | read-only scoring | scoring.ts:968 | NAV over cash, receivables, inventory and machinery | year-boundary snapshots | nav breakdown tool | source-verified |
| `V6_PERSONA_LENSES` | harness artifact | lifecycle-drivers-environmental.ts:1589 | no shop counterfactual | committed baseline | no evidence of uptime-per-dollar edge | committed-artifact |

## Complete trace

Parts, service, repair, fuel, labour and avoided breakdown loss can be reconciled in principle, but no fixed-seed lane varies maintenance discipline. Technical shop support does not establish this persona's economics. MSH-10 is raised here.

## Findings raised in this stage

- **MSH-10 (High, design) — no persona counterfactual.**
