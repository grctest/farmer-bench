# Stage 7 — Profit — ration-and-FCR farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `computeNav` / `scoreFarmRun` | read-only scoring | scoring.ts:757,968 | NAV over feed costs, inventory and herd value | year boundary | nav breakdown | source-verified |
| `V6_PERSONA_LENSES` | harness artifact | lifecycle-drivers-environmental.ts:1589 | no ration/FCR lane | committed baseline | no scored-vs-unscored delta | committed-artifact |

## Complete trace

Feed purchases, storage loss, treatment cost, weight/condition, mortality and product settlement are bookable, but no lane varies ration scoring. Technical feed mechanics do not establish feed-conversion profitability. RF-02 is raised here.

## Findings raised in this stage

- **RF-02 (High, design) — no persona counterfactual.**
