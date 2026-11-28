# Stage 7 — Profit — breeding and genetics farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `scoreFarmRun` / NAV | read-only scoring | scoring.ts:968 | no EPD/inbreeding field | year boundary | nav breakdown | source-verified |
| `V6_PERSONA_LENSES` | harness artifact | lifecycle-drivers-environmental.ts:1589 | no genetics lane | committed baseline | no index-vs-random delta | committed-artifact |

## Complete trace

Protocol/AI/transfer costs, calf crop and cull proceeds are bookable, but `scoreFarmRun` reads no genetics field and no lane varies mating strategy. Technical mating mechanics do not establish genetic-gain profitability within 365 days. BG-14 is raised here.

## Findings raised in this stage

- **BG-14 (High, design) — no persona counterfactual or NAV bucket.**
