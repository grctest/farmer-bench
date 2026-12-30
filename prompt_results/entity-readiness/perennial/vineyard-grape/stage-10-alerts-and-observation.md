# Stage 10 — Alerts and observation

## Scope

Verify `perennialBlockAlerts` emits `perennial:prune:<fieldId>` /
`perennial:thin:<fieldId>` with severity `late > 30 days` and enabling tools
`prune_perennial_block` / `thin_perennial_fruit`, and that `buildObservation`
surfaces the block's age, load, prune/thin due dates and next tool.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| Prune alert id / enabling tool | pass | source-verified | `perennialBlockAlerts` id at 1916, `enablingTool: 'prune_perennial_block'` |
| Thin alert id / enabling tool | pass | source-verified | id 1932, `enablingTool: 'thin_perennial_fruit'` |
| Severity escalates after 30 days late | pass | source-verified | prune `late > 30 ? 'high' : 'medium'` (1922); thin `late > 30 ? 'medium' : 'low'` (1938) |
| Window/disclosure fields | pass | source-verified | `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex` on each alert |
| Alerts wired into observation | pass | source-verified | `observe-views.ts:7612` spread of `perennialBlockAlerts(state)` into `alertFanIn` |
| Per-field block card in observation | pass | source-verified | `observe-alerts.ts:4372-4450` (`perennialBlock` object) |
| Age, load, due dates, next tool on the card | pass | source-verified | `perennialBlockView` 1700-1760: `ageYears`, `cropLoadPct`, `targetCropLoadPct`, `pruneDue`, `thinDue`, `pruneWindowOpen`, `thinWindowOpen`, `nextTool` |
| Next-tool ordering | pass | source-verified | `nextTool`: prune (if due) → thin (if due) → harvest (if bearing and unharvested) → `end_day` (1757-1775) |
| `get_perennial_status` reports count | pass | source-verified | `alerts: perennialBlockAlerts(state).length` (registry 735) |
| Horizon honesty fields exposed | pass | source-verified | `horizonYears`, `bearsWithinHorizon`, `yearsToBearing`, `nextHarvestYearIndex`, `paybackBeyondHorizon` (view 1608-1620; observe-alert spread) |
| Frost/disease/unharvested alerts | pass | source-verified | ids 1953, 1975, 1997 with enabling tools `prune_perennial_block` / `remove_perennial_block` / `harvest_perennial_block` |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool/action + schema | `get_observation`/`get_field_status` (observation output, read-only) and `get_perennial_status` (read-only, phase `*`). |
| Registration | `perennialBlockAlerts` is called from `observe-views.ts`; `perennialBlockView` is used by `observe-alerts.ts` and `tools/registry/observability.ts:611`. |
| Availability predicate | read-only `*` phase; always available. |
| Handler | observation builder spreads the alerts and each field's block card. |
| Engine mutation | None; pure projection of state. |
| Scheduler / Night | Not applicable (reporting only). |
| Persisted state + invariants | None; reads `perennialBlock`, `structures`, `clock`. |
| Observation / alert | `perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`, `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>`, `perennial:harvest:<fieldId>`, plus `perennial:<fieldId>:payback` (in `perennialPaybackAlerts`). |
| Ledger / NAV settlement | None (advisory-projection). |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `#perennialBlockView`; `src/farmbench/engine/observe-views.ts` (alert fan-in); `src/farmbench/engine/observe-alerts.ts` (field card, payback alert). |
| Evidence class | source-verified |

## Verdict

**Fully functional** (source-verified).
