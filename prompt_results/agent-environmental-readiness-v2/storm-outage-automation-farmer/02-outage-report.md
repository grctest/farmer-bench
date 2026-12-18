# Stage 2 — Outage report

Question: can the agent report an outage, and is it bounded and modelled?

## What works

- **source-verified** `src/farmbench/engine/power-system.ts#reportGridOutage`
  (power-system.ts:246-325) validates `days` as a safe integer in `1..MAX_OUTAGE_DAYS` (30,
  power-system.ts:116), refuses a second report while the grid is down unless `extend`
  (`ALREADY_OUT`), normalises `cause` to a closed set (storm ids, `power_outage`,
  `unspecified`, `unclassified`) and writes `gridUp: false`, `outageDaysRemaining`, `cause`
  and defaulted generator fields.
- **source-verified** natural hazards share the same representation:
  `reportStormGridOutage` (power-system.ts:463-473) and the event loop in
  `src/farmbench/engine/events.ts:1144-1176` call it for `storm`, `derecho`, `hail`,
  `blizzard`, `winter_storm` and `power_outage`. The background roll
  (events.ts:1246-1275) and compound campaign steps (events.ts:874-915) also land here.
- **source-verified** `report_grid_outage` is a real registered tool
  (`src/farmbench/tools/registry/operations.ts:930-971`, phase `*`), and a single call is
  bounded at 30 nights.
- **source-verified** `outageDaysRemaining` is invariant-checked to `0..MAX_OUTAGE_DAYS`
  (`src/farmbench/engine/state/invariants-extra.ts:367-405`).

## Gaps

- **source-verified** the tool description advertises `extend=true`
  (operations.ts:938) and the handler reads `cause` and `extend` (operations.ts:939-945),
  but neither key exists in the provider schema or the dispatch schema:
  `input-schema-fallbacks.json` records `report_grid_outage: ["action","days"]`,
  `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199`) contains neither, and
  `VALIDATION_ARG_KEYS` (`registry.ts:638-653`) is what the closed operation validation
  schema is built from. A native agent that follows the description gets
  `VALIDATION_ERROR`. The only coverage is a direct-handler test that bypasses the
  dispatcher (`tests/unit/engine/enh-slice-25b.test.ts:332-357`).
- **source-verified** the engine path remains uncapped per crop year: no
  `outageDaysReportedThisYear` exists, no storm/incident id is required, and `extend`
  computes `min(30, max(prior, days))` (power-system.ts:303-305). It is unreachable today
  only because of the schema gap above; fixing the schema re-opens the prompt's High caveat.
- **source-verified** a self-reported outage is unattributed: it opens no incident, posts
  no damages or insurance path, and can be repeated after each restore (up to 12 × 30
  nights a year). The agent can manufacture outage bookkeeping at will.
- **source-verified** the reported outage is not tied to the crop year. A 30-night report on
  day 350 carries into the next year, and the `power:outage_end` named deadline clamps at
  day 365 (`observe-alerts.ts:942-945`), so the projected restore day is wrong across the
  boundary.
- **source-verified** two independent outage generators exist with different consequences:
  the background roll (0.25/year, no incident) and the catalog `power_outage` event
  (0.20/year, opens a `power_outage` incident). See 05-compound-disaster.md.

## Fix

- Give `report_grid_outage` a hand-written `inputSchema` (or add `cause`/`extend` to
  `TOOL_ARG_KEYS_BY_NAME` and `COMMON_TOOL_ARG_KEYS`) so the advertised surface matches the
  handler, and add a dispatcher-level test, not only a direct-handler test.
- `src/farmbench/engine/power-system.ts#reportGridOutage`: persist
  `outageDaysReportedThisYear` keyed by crop year, cap cumulative reported days (e.g. 30),
  require a live storm or incident id for `extend`, and reset at the year boundary.
- Attribute a self-reported outage to an incident (or refuse it outside a real storm) so it
  cannot be used as free bookkeeping.
