# Stage 1 — Orientation (partially functional)

`brewedable`/status reads expose protocol, transfer and pending-AI state, but the new read tool is hidden on crop-only farms and cannot show the AI-date rollover defect.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_advanced_reproduction_status` `src/farmbench/tools/registry/advanced-reproduction.ts:90` (`phase:'*'`, readOnly); `LIVESTOCK_ONLY_TOOLS` `src/farmbench/tools/registry.ts:~680` includes `schedule_sync_protocol`/`transfer_embryo` |
| Reachable | Pass | source-verified | `availableToolsForState` `registry.ts:714` hides both mutation tools until `hasDomain(state,'livestock')` |
| Executed | Pass | source-verified | status tool returns `pending: advancedReproductionAlerts(state).length` (`advanced-reproduction.ts:108`) |
| Effective | Pass | source-verified | `advancedReproductionAlerts` `src/farmbench/engine/advanced-reproduction.ts:431` |
| Observable | Pass | source-verified | alerts also projected in `src/farmbench/engine/observe-views.ts:2882` |
| Settled/durable | Pass | source-verified | `advancedReproduction` seam on `HerdState` (`lat.md/state-seams.md`) |
| Repeatable | Pass | source-verified | pure status reads |

## Trace

Public tools: `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics`. The status tool calls `advancedReproductionAlerts(state)` and returns a pending count; `get_herd_status` publishes breeding state; `get_genetics` publishes the genetics ledger used by `donorGeneticsStamp`. `breedable(speciesId)` (`advanced-reproduction.ts:116`) returns `'cow'|'ewe'|null`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Status tool installed and read-only | source-verified | `tools/registry/advanced-reproduction.ts:90-108` |
| Alerts projected into observation | source-verified | `observe-views.ts:28,2882` |
| Livestock-only gating | source-verified | `registry.ts#availableToolsForState`, `LIVESTOCK_ONLY_TOOLS` |

No finding at this stage. No runtime probe.
