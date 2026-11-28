# Stage 6 — Hazards — ration-and-FCR farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=feed` with `moldRisk` | moldRisk, minerals | manageLivestock | ingredient-name hazard check plus lot-level moisture/spoilage | health factor in tick | treatment records observable | source-verified |
| `set_mineral_deficiencies` | deficiency list | livestock follow-up registry | mineral balancing dose and copper toxicity/withdrawal persisted | withdrawal at sale | sale gate blocks treated animals | source-verified |

## Complete trace

Mineral balancing, copper toxicity and withdrawal days are live and enforced at all sale outlets via `livestockSaleGate`; rejected calls do not partially debit inventory. The ingredient-name `feedHazard` path still recognizes only four legacy strings, so catalog SKUs are not flagged (RF-03).

## Findings raised in this stage

- **RF-03 (Low) — catalog SKUs unflagged on ingredient path.**
