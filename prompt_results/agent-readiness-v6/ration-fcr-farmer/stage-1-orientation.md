# Stage 1 — Orientation — ration-and-FCR farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_herd_status`, `manage_livestock action=inspect\|reserves\|growth_curve`, `get_winter_ration` | phase `*`/`M/A/E`, read actions | livestock + foundation registries | state-derived reserve, quality, weight and condition reads | none | ration/shortage readings name next feeding or water action | source-verified |

## Complete trace

All three read surfaces are single registered tools; reserve and shortage readings are state-derived and point at feeding or water actions. The only visible gap is that FCR itself is not projected (RF-04).

## Findings raised in this stage

- **RF-04 (Low) — no FCR readout.**
