# Stage 3 - Controls (discover targets, coverage, cost, efficacy)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `WILDLIFE_CONTROLS` is published through `get_wildlife_status` (resolved hidden-catalogue concern). |
| Reachable | pass | Read-only. |
| Executed | pass | Each control publishes target species, coverage, cost per acre and persistence/decay through `controlEfficacy`.
| Effective | pass | `wildlifeTreatmentDecision` returns real treat/threshold/net-benefit fields and the status publishes them (resolved M-62-2); `install_wildlife_control` accepts `enforcePayback`/`requireEconomicPayback`.
| Observable / recoverable | pass | Profiles name what each control targets.
| Settled / durable | n/a | Read-only.
| Repeatable / economical | pass | Deterministic.

## Trace

- Engine: `WILDLIFE_CONTROLS`, `controlEfficacy`, `wildlifeTreatmentDecision`, `economicThresholdForSpecies`.
- Observation: wildlife status.
- Ledger/NAV: none.

## Notes

No defect found.
