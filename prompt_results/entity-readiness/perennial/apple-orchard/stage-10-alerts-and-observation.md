# Stage 10 — Alerts and observation

**Result: fully functional.** All gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass (live fan-in callers) · Effective pass · Observable pass · Settled N/A (read-only) · Repeatable pass.

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `get_perennial_status` (150.8, `*`, readOnly), `get_perennial_profiles` (150.85, `*`, readOnly), `get_field_status`/`get_observation` via observability | source-verified | No schema args needed; read-only |
| Registration / availability | Single entries; phase `*`; admitted by `isAgentAdmitted` | source-verified | Available in every phase |
| Handler | `get_perennial_status` calls `perennialBlockAlerts(state).length`; observability `get_field_status` calls `perennialBlockView(state, field)` | source-verified | — |
| Engine mutation | None | source-verified | — |
| Scheduler / Night caller | `observe-views.ts#buildObservationViews` alert fan-in calls `perennialBlockAlerts(state)`; `observe-alerts.ts` field observation calls `perennialBlockView` | source-verified | Live callers verified |
| Persisted state / invariants | Alerts derive from `lastPruneSeasonStartYear`, `lastThinYearIndex`, `frostInjuryPct`, `diseasePressurePct`, `yieldHistory`, clock | source-verified | No caller-supplied labels |
| Observation / alert | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, plus `perennial:frost:`, `perennial:disease:`, `perennial:harvest:`; expected windows, next open day/year, enabling tool, severity | source-verified | Actionable |
| Ledger / NAV settlement | None | source-verified | — |
| Exact source symbols | `engine/perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView`, `#daysPastWindow`, `#nextWindowOpen`; `engine/observe-views.ts:5049`; `engine/observe-alerts.ts:3904`; `tools/registry/observability.ts:581` | source-verified | — |

## Complete trace

`perennialBlockAlerts(state)` iterates fields with a block and emits:

- `perennial:prune:<fieldId>` when the last paid prune's care season differs from the current one; `expectedWindow {350,70}` for apple, `late = daysPastWindow(day,350,70)`, `severity: late > 30 ? 'high' : 'medium'`, `nextOpenDay`/`nextOpenYearIndex` from `nextWindowOpen`, `enablingTool: 'prune_perennial_block'`.
- `perennial:thin:<fieldId>` when `lastThinYearIndex !== yearIndex`; window `{100,160}`, `severity: late > 30 ? 'medium' : 'low'`, `enablingTool: 'thin_perennial_fruit'`.
- `perennial:frost:` / `perennial:disease:` (persisted injury/disease with enabling `prune_perennial_block` / `remove_perennial_block`) and `perennial:harvest:` for a bearing block with no harvest after the thin window (enabling `harvest_perennial_block`).

`daysPastWindow` handles the wrap window correctly (a day between 70 and 350 is late by `day − endDay`; a day before the start in a plain window reopens next year), and `nextWindowOpen` reports the next actionable opening. The prompt's `late > 30 days` severity rule is implemented as high for prune and medium for thin, both with a disclosed next enabling tool.

`perennialBlockView(state, field)` publishes `cropId`, `ageYears`, `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, `cropLoadPct`, `targetCropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `lastThinYearIndex`, `nextTool` and `nextHarvestYearIndex`. `nextTool` follows persisted care stamps (prune → thin → harvest if bearing and not harvested → `end_day`), so a juvenile apple block is told to advance the clock rather than being sent to a guaranteed `NOT_BEARING` harvest. This view is wired into `get_field_status` (`tools/registry/observability.ts:581`) and into the field observation in `observe-alerts.ts:3904-3930` with `basis: 'advisory-projection'`, `settlementInput: false` and explicit `projectedFields`.

`get_perennial_status` also publishes `paybackBeyondHorizon` and a `warning`, and its result carries `horizonWarning` when any block cannot monetize in the 365-day year. `get_perennial_profiles` publishes `noMonetizationPath` and `inHorizonSaleOutlet: null` for apple. All values are derived from profiles/block/structure/clock, not caller labels.

## Failure / recovery

No mutation and no destructive path. A missing block yields no view and no alerts, which is the correct neutral state. Enabling tools named in alerts are all admitted provider-visible names; `enabling-tool-integrity` validates references at construction.
