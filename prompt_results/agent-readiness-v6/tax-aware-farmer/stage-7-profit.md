# Stage 7 — Profit — tax-aware farmer

**Stage verdict: Not verifiable.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `computeNav` / `scoreFarmRun` | read-only scoring | scoring.ts:757,968 | tax due, refunds, penalties, gains, prepaids, debt in NAV | year boundary | nav breakdown | source-verified |
| `V6_PERSONA_LENSES` | harness artifact | lifecycle-drivers-environmental.ts:1589 | no tax lane | committed baseline | no timely-vs-naive delta | committed-artifact |

## Complete trace

Tax due, refunds, penalties, property tax, capital gains, prepaid assets, debt and terminal NAV are bookable, but no lane varies filing strategy and election inputs cannot change tax due today. TAX-01 and TAX-05 are raised here.

## Findings raised in this stage

- **TAX-05 (High, design) — no persona counterfactual.**
- **TAX-01 (High) — election inputs are validation-only.**
