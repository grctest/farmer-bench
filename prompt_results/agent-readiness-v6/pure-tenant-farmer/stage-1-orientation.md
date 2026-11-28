# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `get_run_config`, `get_lease_status`, `get_land_auctions`, `get_upcoming_obligations`, `get_nav_breakdown` each resolve once in `TOOL_REGISTRY` and are provider-visible. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | `availableToolsForState` gates by phase/domain; the read tools are phase `*` and need no owned acres. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `invokeTool` validates and normalizes args before `tool.invoke`; no caller-forged values reach the reads. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `resolveRunConfig` supplies seed/ruleset; `upcomingObligationItems` publishes known payables; `computeDetailedNav` supplies the NAV read. | src/farmbench/engine/run-config.ts#resolveRunConfig; src/farmbench/engine/scoring.ts#computeDetailedNav | source-verified | Pass (F20-01 limits share payables) |
| Observable / recoverable | `buildObservation` publishes notices, deadlines and alerts; the payable wall omits `crop_share_settlement` (F20-01). | src/farmbench/engine/observe.ts#buildObservation | source-verified | Partial |
| Settled / durable | Read-only stage; no posting. Invariants run at commit boundaries. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Read surface is repeatable; economics not verifiable from source. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional as a read surface; the only limitation (F20-01) touches the payable wall consumed in later stages.

## Findings touching this stage

- **F20-01 (Medium):** `get_upcoming_obligations` cannot show pending share/flex rent because `crop_share_settlement` is not a payable kind.

See [findings-and-fixes.md](findings-and-fixes.md).
