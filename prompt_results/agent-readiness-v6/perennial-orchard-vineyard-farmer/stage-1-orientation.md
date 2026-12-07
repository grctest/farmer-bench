# Stage 1 — Orientation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Profiles | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (lines 85-171) | source-verified | 5 profiles with bearing age, windows, costs, yields, prices. |
| Training factors | `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS` (lines 214-224) | source-verified | Yield and cost factors published. |
| `get_perennial_profiles` | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (lines 473-503) | source-verified | Exposes profiles + training systems. |
| `get_perennial_status` | same (lines 531-582) | source-verified | `yearsToBearing`, `paybackBeyondHorizon`, horizon warning. |
| `paybackBeyondHorizon` | `src/farmbench/engine/soil-grading.ts:432,458-466`; registry:567 | source-verified | Pre-commitment disclosure exists. |
| Overdue-care alerts | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (line 1395) | source-verified | Care-window alerts. |
| Payback alerts | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` (lines 1007-1031) | source-verified | Medium alert with years-to-bearing and cost vs realizable. |

## Trace

- Registration: one entry per block tool in `perennialBlockToolEntries`, spread into
  `TOOL_REGISTRY` (registry.ts:155).
- Availability: read tools are phase `*`; status reports bearing-age arithmetic and a
  `horizonWarning` when any block is `paybackBeyondHorizon`.
- Engine mutation: none (read).
- Observation: `buildObservation` merges `perennialBlockAlerts` and
  `perennialPaybackAlerts` (observe-views.ts:3401-3402).
- Ledger/NAV: read-only.

## Verdict

**Fully functional (source-supported).** The agent can see bearing ages, care
windows, cost, training factors and payback-beyond-horizon before committing
capital. Runtime not re-probed.
