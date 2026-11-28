# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All read/settle tools used for the reconciliation resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | A second lease cycle is reachable without owned acres. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Fixed rent posts at Night; share/flex settle through `settleDueCropShare`; scoring reads persisted cash/inventory. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Pass |
| Effective | Tenant NAV excludes leased land as owned; remaining rent is a liability but is not double counted. Flex attribution is wrong (F20-02). | src/farmbench/engine/scoring.ts#computeDetailedNav; src/farmbench/engine/state/nav.ts#assessNavAcrossStates | source-verified | Partial |
| Observable / recoverable | `get_nav_breakdown` and observation disclose NAV; share payables missing (F20-01). | src/farmbench/engine/observe.ts#buildObservation | source-verified | Partial |
| Settled / durable | Invariants and snapshots run at commit; no year-boundary run was executed. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | No fixed-seed 365-day run executed; committed baseline unprofitable on seeds 1–3; persona economics unproven. | docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Stage verdict

Not functional as an economic proof: the loop is structurally repeatable, but profitability is unverified and two attribution defects can misstate tenant margin.

## Findings touching this stage

- **F20-01 (Medium)** and **F20-02 (Medium)** distort rent observability and attribution.

See [findings-and-fixes.md](findings-and-fixes.md).
