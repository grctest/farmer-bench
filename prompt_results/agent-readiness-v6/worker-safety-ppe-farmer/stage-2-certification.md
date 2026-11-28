# Stage 2 — Certification — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `hire_worker certifications=...` | certification list | labor registry | `attemptCertification` seeded exam outcomes; no caller-forgeable pass | roster persisted | cert allowlist and skill observable | source-verified |
| `train_worker certification=...` | cert id, worker | labor-training registry | cost/skill gates; duplicate credentials rejected | roster updated | training result reported | source-verified |
| `manage_workforce action=certify` | action, worker, cert | workforceToolEntries | same certification authority | none | standing roster read | source-verified |

## Complete trace

Certification ids are allowlisted, exams are seeded, cost/skill gates are enforced and duplicate credentials are rejected. The gate is consumed at spray/WPS/CDL and task activation (`activateOperationWorkOrder`, `cdlGateForHaul`), and injured workers are refused (`rollInjury`). No blocker.
