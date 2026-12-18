# Stage 10 — Alerts and observation

Result: **partially functional** (source-verified). Alerts and the block view are
live and actionable, but lateness math and the `nextTool` hint can mislead
(PG-03, PG-04, PG-15).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_perennial_status` (order 150.8), `get_perennial_profiles` (150.85) and `get_field_status` carry the projections; no separate alert tool. | source-verified |
| Reachable | `perennialBlockAlerts` and `perennialBlockView` have live callers; no hidden prerequisite. | source-verified |
| Executed | `buildObservation` composes `fieldDecisionProjection` (`:4413`) and `perennialPaybackAlerts` (`:4483`); `observe-views.ts:5049` spreads `perennialBlockAlerts`. | source-verified (dispatcher not probed) |
| Effective | State-derived age/load/care stamps and windows reach the agent; no caller labels are trusted. | source-verified |
| Observable | `FieldObservation.perennialBlock` with `basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool`, `nextHarvestYearIndex`, `bearsWithinHorizon`. | source-verified |
| Settled/durable | Observations are projections; no write. | source-verified |
| Repeatable | Pure projections of the same block seam used by settlement. | source-verified |

## Complete trace

- **Alerts.** `engine/perennial-blocks.ts#perennialBlockAlerts` (`:1648-1785`)
  emits:
  - `perennial:prune:<fieldId>` when the care season lacks a paid prune,
    `enablingTool: 'prune_perennial_block'`, severity
    `late > 30 ? 'high' : 'medium'` (`:1678-1701`);
  - `perennial:thin:<fieldId>` when `lastThinYearIndex !== yearIndex`,
    `enablingTool: 'thin_perennial_fruit'`, severity
    `late > 30 ? 'medium' : 'low'` (`:1702-1717`);
  - `perennial:frost:<fieldId>`, `perennial:disease:<fieldId>` and
    `perennial:harvest:<fieldId>` with their enabling tools (`:1718-1782`).
  `daysPastWindow` (`:1621-1627`) and `nextWindowOpen` (`:1634-1645`) are the
  lateness/next-open helpers; the former overstates lateness before a plain
  window opens (PG-03), the latter reports a stale open-day (PG-15).
- **Block view.** `#perennialBlockView` (`:1524-1602`) returns age, years to
  bearing, target/current load, stand health, last prune/thin, `horizonYears =
  1`, `bearsWithinHorizon`, `nextTool` and `nextHarvestYearIndex`. The `nextTool`
  ladder (`:1582-1595`) checks prune → thin → harvest → `end_day`, but does **not**
  check whether the named window is open, so a closed-window prune/thin can be
  recommended (PG-04).
- **Live callers.** `tools/registry/perennial-blocks.ts:698` (status alert
  count), `tools/registry/observability.ts:578-587` (`perennialBlock` +
  `perennialQualityFactor`), `engine/observe-alerts.ts:3904-3924`
  (`fieldDecisionProjection`), `engine/observe-views.ts:5049-5050`,
  `engine/observe.ts:4413,4483` (`buildObservation`).
- **Advisory honesty.** `observe.ts:4223-4233` marks the four projection fields
  advisory; `observe-alerts.ts#perennialPaybackAlerts` (`:1112-1143`) uses
  `basis: 'advisory-projection'`, `settlementInput: false`. For grape it reports
  "horizon ends before bearing".
- **`get_perennial_profiles`** discloses `noMonetizationPath: true` and
  `inHorizonSaleOutlet: null`, and `ownerHourGateDisclosure` tells the agent
  whether the owner-hour cap is enforced or advisory with a reason
  (`tools/registry/perennial-blocks.ts:89-107,566-606`).

## Defects

PG-03 (Medium), PG-04 (Medium), PG-15 (Low), PG-06 (Medium: the payback
projection's realizable value ignores the training yield factor).

## Regressions

- Positive (not run): a grape block on day 350 with no prune publishes a high
  severity `perennial:prune:<field>` alert with `enablingTool` and next opening
  day 345; field status shows `yearsToBearing: 2`, `bearsWithinHorizon: false`.
- Negative (not run): an agent following `nextTool` at day 100 (closed prune
  window) is not sent to a guaranteed `PRECONDITION_FAILED` after the fix; a
  day-50 thin alert does not claim "245 day(s) late".
