# Stage 7 — Profit — price-forecast marketer farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `scoreFarmRun` / `computeNav` | read-only scoring | scoring.ts:968 / :757 | NAV from cash, receivables, inventory and assets | year-boundary snapshots | nav breakdown tool available | source-verified |
| `V6_PERSONA_LENSES` / reference baseline | harness artifact | lifecycle-drivers-environmental.ts:1589 | counterfactual lane definitions | committed baseline | no price-forecast persona entry | committed-artifact |

## Complete trace

Information spend, plan records and realized sale prices can be reconciled in principle, but no fixed-seed lane varies forecast accuracy: the committed `price-forecast-farmer` lens is a `marketLens` that sets `market.corn price` directly (`lifecycle-drivers-environmental.ts:1069`) and `V6_PERSONA_LENSES` has no entry for this persona. Technical timing support does not establish this persona's economics. PFM-08 is raised here.

## Findings raised in this stage

- **PFM-08 (High, design) — no persona counterfactual demonstrates profitability.**
