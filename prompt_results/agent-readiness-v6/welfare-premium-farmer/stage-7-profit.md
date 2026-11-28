# Stage 7 — Profit — welfare-premium farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `computeNav` / `scoreFarmRun` | read-only scoring | scoring.ts:757,968 | premium cash and care costs in NAV | year boundary | nav breakdown | source-verified |
| `V6_PERSONA_LENSES` | harness artifact | lifecycle-drivers-environmental.ts:1191,1589 | no welfare-building lane | committed baseline | no real premium delta | committed-artifact |

## Complete trace

Care, housing, training, transport, disposal and treatment costs are bookable, but no lane builds welfare bands through public tools. The committed lens writes the premium field directly. WP-02 is raised here.

## Findings raised in this stage

- **WP-02 (High, design) — no persona counterfactual.**
