# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

`get_field_status`, `get_scouting_history` and `get_observation` are registered read-only tools. They publish persisted stand state, bounded scouting history, resistance, and pest alerts with enabling tools, so the agent can plan a scouting round before spending anything.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_field_status` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Exposed | `get_scouting_history` | `src/farmbench/tools/registry/info-economy.ts:81.5` entry (`:756-780`) | source-verified |
| Exposed | `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Reachable | no prerequisite (field optional) | read-only handlers, phase `*` | source-verified |
| Executed | combines paid visits and field walks | `get_scouting_history` reads `info.scoutingHistory` and `field.scoutingHistory` (`info-economy.ts:762-780`) | source-verified |
| Effective | history is bounded | `SCOUTING_HISTORY_LIMIT = 12` for records (`scouting.ts:31`), field history sliced to 12 (`field-work.ts:944-950`) | source-verified |
| Effective | alerts carry enabling tools | `pestObservationAlerts` (`pests.ts:634-700`), `enablingTool: 'spray_field'` | source-verified |
| Effective | resistance is visible | `sprayResistanceDecision` (`field-work-resistance.ts:36-39`) published by `scout_field` and field observation |
| Observable | summary per focus | `summarizeScoutingHistory` (`scouting.ts:311-333`) | source-verified |
| Settled | n/a | no mutation | source-verified |
| Repeatable | pure read | same state, same output | source-verified |
| Runtime | a season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| History is per focus with visits/precision | `summarizeScoutingHistory` (`scouting.ts:323-332`) | source-verified |
| Old reads age out deterministically | `appendScoutingRecord` slice (`scouting.ts:281-284`) | source-verified |
| Alert threshold matches settlement economics | `pestObservationAlerts` reuses `pestTreatmentDecision` (`pests.ts:683-692`) | source-verified |
| Field status includes zone detail | `getZoneDetail` (observability) | source-verified (entry) |

## Gaps

- None established in this stage.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
