# 01 — Orientation

Trace `get_herd_status`, `get_observation`, `get_waste_status`, and
`manage_predation action=status`: are deaths, undisposed stock, severity,
deadline clocks, and enabling tools visible?

Evidence class: **source-verified** throughout (runtime not re-probed).

## Tools and schemas

| Tool | Registration | Phase | Schema (provider-facing) | Reachability |
|---|---|---|---|---|
| `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0) | `*` | generated/read-narrowed: `includeProvenanceGapReport`, paging args | always listed, read-only |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130) | `*` | hand-written: `herd_id`, `detail` (`herd|cohort|individual`), `cursor`, `limit` | always listed |
| `get_waste_status` | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (order 40) | `*` | generated: `collectionDay`, `day`, common keys | always listed |
| `manage_predation` | `src/farmbench/tools/registry/predation.ts#predationToolEntries` (order 95.4) | `M/A/E` | generated + conditional required (`install`→`controlId`): `action`, `herdId`/`herd_id`, `controlId`/`control_id`, `permit`, `method`, plus common keys (`guardianHerdId` from `COMMON_TOOL_ARG_KEYS`) | always listed (no `available` predicate) |

`schema` parity: `TOOL_REGISTRY` spreads all three entry arrays
(`src/farmbench/tools/registry.ts` lines 180/188/201); `exportToolSchemas`
exports `providerVisibleTools()`; `validateToolArgs` uses `validationInputSchema`
(closed domain-wide set with the tool's `allOf`), then `unsupportedToolArgs`
checks declared provider keys; `normalizeToolArgKeys` mirrors snake_case.

## Stage trace

| Element | Source symbol | Behaviour | Evidence |
|---|---|---|---|
| Death records | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | on Night, `appendHerdMovement(base, {kind:'death', head: deaths, ...})` when `deaths > 0`; dystocia stillbirth also appends a `death` row | source-verified |
| Predation deaths | `src/farmbench/engine/predation.ts#advancePredationNight` | a kill appends a `death` movement so disposal clocks see it | source-verified |
| Observation disposal slice | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` attached via `src/farmbench/engine/observe.ts#buildObservation` | per herd with ≥1 death: `herdId, deathDay, deadlineHours, disposed, daysSinceDeath, hoursRemaining, overdue, warningBand, enablingTool`; capped at `SALES_SLICE_LIMIT` (4) | source-verified |
| Deadline clock in herd read | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview` called by `src/farmbench/tools/registry/foundation.ts#herdStatus` | returns `code` (`DISPOSAL_ROUTINE|DISPOSAL_DUE`), `deadlineDays`, `daysLate`, `wouldBeChargeCents`, `entericPressure`, `note` | source-verified |
| Predation/hygiene alert | `src/farmbench/engine/predation.ts#predationAlerts` read by `manage_predation action=status` | for registered herds with uncollected carcasses: message with `deadlineHoursRemaining`, `enablingTool: 'manage_predation'` | source-verified |
| Overdue notice | `src/farmbench/engine/predation.ts#deadStockDisposalGate` + `deadStockOverdueNoticeId` in `advancePredationNight` | one `DEAD_STOCK_OVERDUE` notice per herd/day naming `manage_predation` | source-verified |
| Night compounding notice | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` | `DISPOSAL_COMPOUND` notice `NOTICE-DISPOSAL-<herd>-<year>-<day>` | source-verified |
| Waste status | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`get_waste_status`) | collection due / last pickup / night sweep; **no dead-stock, severity, deadline or inspection data** | source-verified |

## What the agent can see

- **Deaths**: only as a count (`movements` length) in `get_herd_status`, plus
  the latest `deathDay` / `daysSinceDeath` in `get_observation.sales.disposal`.
- **Undisposed stock**: `get_observation.sales.disposal.disposed`,
  `alert`, and `get_herd_status.disposalCompoundingPreview.code === 'DISPOSAL_DUE'`
  for unregistered herds. For predation-registered herds, `predationAlerts`
  also gives `deadlineHoursRemaining`.
- **Severity / deadline**: `deadlineHours` (24–72, from
  `deadStockConditionSeverity` → `deadStockDeadlineHours`) and
  `hoursRemaining` / `deadlineDays`. **Severity itself is never shown.**
- **Enabling tool**: `manage_predation action=dispose` / `husbandry_task task=dispose`
  are named in `predationAlerts` (as `manage_predation`), `DEAD_STOCK_OVERDUE`
  and `noticeEnablingTool` **except** `get_observation.sales.disposal.enablingTool`,
  which is `manage_livestock` — a tool with no dispose action (DS-02, confirmed open).

## Gaps found at this stage

1. **DS-02 (open, Medium):** `src/farmbench/engine/observe-views.ts` sets
   `enablingTool: 'manage_livestock'` on the disposal slice. `MANAGE_LIVESTOCK_ACTIONS`
   (`registry-livestock.ts`) has no `dispose` verb. The valid entries are
   `husbandry_task task=dispose` and `manage_predation action=dispose`.
2. **Readout is not the pairing authority (Medium):** `disposed` is computed as
   "any dispose task with ordinal ≥ the latest death day". One disposal after
   `N` deaths makes the observation say `disposed: true` while
   `pairedDisposalClear` still leaves `N-1` deaths outstanding (and compounding
   continues). See F6.
3. **`get_waste_status` does not expose dead stock**; the deadline lives only
   in the sales slice / herd preview, split across three tools.
4. **Predation alerts require `manage_predation action=register`**; an
   unregistered flock (the opening state) has no alert path, only the
   observation slice and herd preview.
5. **Disposal slice capped at 4 herds** (`SALES_SLICE_LIMIT`); larger farms lose
   visibility of the fifth herd onward (Low).

## Gate assessment

- Exposed: pass.
- Reachable: pass (read-only tools always listed).
- Observable/recoverable: **partial** — state is visible, but the primary
  disposal slice's `enablingTool` is wrong and the `disposed` flag can disagree
  with the engine pairing.
