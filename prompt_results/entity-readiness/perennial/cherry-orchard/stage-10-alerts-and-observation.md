# Stage 10 — Alerts and observation

**Result: fully functional. Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓.

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Canonical prune/thin alert ids | `perennial-blocks.ts#perennialBlockAlerts` pushes `perennial:prune:<fieldId>` and `perennial:thin:<fieldId>` | source-verified | pass |
| Severity late > 30 days | prune `late > 30 ? 'high' : 'medium'`; thin `late > 30 ? 'medium' : 'low'`; `daysPastWindow` handles the wrap-around 355–65 window | source-verified | pass |
| Enabling tools | `prune_perennial_block` / `thin_perennial_fruit`; both are registered provider-visible names | source-verified | pass |
| Alerts reach the agent | `observe-views.ts:5049` spreads `perennialBlockAlerts(state)` and `perennialPaybackAlerts(state)` into the observation alert list used by `buildObservation` | source-verified | pass |
| `buildObservation` surfaces age/load/next tool | `observe-alerts.ts:3904-3930` builds `perennialBlock` from `perennialBlockView` with `ageYears`, `cropLoadPct`, `targetCropLoadPct`, `lastPruneYearIndex`, `lastThinYearIndex`, `enablingTool: block.nextTool`, `yearsToBearing`, `bearsWithinHorizon` | source-verified | pass |
| Prune/thin due dates disclosed | alert `expectedWindow` + `nextOpenDay`/`nextOpenYearIndex`; tool results carry `careWindowData(...expectedWindow, windowOpen, nextOpenDay)`; `get_perennial_profiles` publishes both care windows | source-verified | pass |
| Horizon honesty surfaced | `perennialBlockView.bearsWithinHorizon` false and `perennialPaybackAlerts` warning for cherry | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `get_perennial_status` (phase `'*'`, read-only)
  returns `blocks` plus `alerts: perennialBlockAlerts(state).length` and a
  `horizonWarning`; `get_perennial_profiles` publishes care windows; the status
  field view is exposed through `get_field_status` and `get_observation`.
- **Registration and availability:** alert-producing helpers are engine
  functions with no registration of their own; the read tools are single
  provider-visible entries in `#perennialBlockToolEntries` and
  `#observabilityToolEntries`.
- **Handler:** `perennialBlockAlerts` walks all fields with a block, computes
  the current care season, and emits prune/thin/frost/disease/harvest alerts
  with stable ids, windows and enabling tools. `observe-alerts.ts#finalizeAlert`
  and `noticeEnablingTool` normalize hints against the installed registry names.
- **Engine mutation:** none — read-only projections.
- **Scheduler / Night caller:** alerts are recomputed from state on each
  observation build; no separate scheduler job.
- **Persisted state and invariants:** alerts are derived from
  `block.lastPruneSeasonStartYear`, `lastThinYearIndex`, `frostInjuryPct`,
  `diseasePressurePct`, `yieldHistory` and the clock; all are bounded by
  `invariants-extra.ts:530-546`.
- **Observation / alert:** `FieldObservation.perennialBlock`
  (`observe.ts:1185-1199`) is assembled from `perennialBlockView` with basis
  `advisory-projection` and `settlementInput: false`; `buildObservation`
  includes it and the payback alerts. `tools/registry/observability.ts:1985`
  also attaches a crop-guide `perennial` block with
  `enablingTool: get_perennial_profiles`.
- **Ledger / NAV settlement:** alerts and views post nothing; they do not drive
  action, so a stale alert cannot mutate cash or inventory.
- **Exact source symbols:** `perennial-blocks.ts#perennialBlockAlerts`,
  `#daysPastWindow`, `#nextWindowOpen`, `#perennialBlockView`;
  `observe-alerts.ts#perennialPaybackAlerts`, field view at 3904;
  `observe-views.ts:5049`; `tools/registry/observability.ts:578-586`, `1985`;
  `engine/observe.ts#buildObservation`, `#FieldObservation`.

## Notes

No finding. The field observation carries last-care *years* and the next tool,
while exact due-day windows are carried on the alerts and tool results; together
they disclose the next enabling step for a cherry block without caller-supplied
values.
