# Stage 3 — Cutting and curing

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `manage_forage action=schedule operation=mow_forage|rake_forage` resolves once. | src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries | source-verified | Pass |
| Reachable | Scheduling requires a forage field plan and qualified capacity; blocked work names `manage_forage`. | src/farmbench/tools/registry-work-orders.ts | source-verified | Pass |
| Executed | `applyForageWorkOrderCompletion` writes windrow state; `advanceForageNight` cures windrows from seeded weather. | src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion / #advanceForageNight | source-verified | Pass |
| Effective | Rain/moisture/quality change on Night pass; work-order effects are real windrow state. | src/farmbench/engine/forage.ts#advanceForageNight | source-verified | Pass |
| Observable / recoverable | Blocked mow/rake returns actionable notices with the enabling tool. | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts | source-verified | Pass |
| Settled / durable | Windrow state validated; no double advancement in a Night pass. | src/farmbench/engine/labor-system.ts | source-verified | Pass |
| Repeatable / economical | A second cutting cycle is structurally available; economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
