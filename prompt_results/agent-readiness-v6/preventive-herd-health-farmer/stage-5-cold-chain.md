# Stage 5 — Cold chain — preventive herd-health farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `advanceHerdWorkNight` | engine | herd-work.ts:438, called from labor-system Night pass | power-dependent fridge warming/excursion decay | Night persistence | alert with enabling tool | source-verified |
| `vaccineEfficacy` / `get_herd_status` | engine + read | vaccine-efficacy.ts; herd status | reads excursions when materialized | none | synthetic zero-excursion view otherwise | source-verified |

## Complete trace

Power outages warm the fridge, excursions decay efficacy and recovery is observable when a real fridge record exists; the Night caller is live. `herdWorkFor` synthesizes a zero-excursion fridge when no record exists and Night only materializes one on outage, so a programme-only farm reports a perfect cold chain with no seam (PHH-8).

## Findings raised in this stage

- **PHH-8 (Low) — synthetic fridge view.**
