# Stage 1 — Orientation — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status` | phase `*`, read-only | observe + compliance registries | `buildObservation` reads persisted safety/labour/wellbeing state | none | certification needs, incidents, PPE stock, filings, enabling tools | source-verified |
| `get_bin_safety_status` | phase `*`, read-only | infrastructure registry | reads bin air/entry hazards | none | entry hazards disclosed | source-verified |
| `get_observation` | phase `*`, read-only | observeToolEntries | projects alerts and opportunities | none | item budget; no safety opportunity (WSP-7) | source-verified |

## Complete trace

All four status tools are registered and state-derived, with required certifications, worker coverage, incidents, PPE stock, filing deadlines and entry hazards disclosed; `buildObservation` names enabling tools for actionable items. The absence of a safety opportunity (WSP-7) is an observability gap, not a status-tool defect.

## Findings raised in this stage

- **WSP-7 (Low) — no safety opportunity points at the levers.**
