# Stage 10 — Alerts and observation

**Stage verdict:** complete (source-verified; runtime not probed). One Low
advisory-accuracy drift is recorded (CH-14).

## Alerts

`perennialBlockAlerts(state)` (`src/farmbench/engine/perennial-blocks.ts`) runs
for every field with a block. Per cherry block it emits:

| Alert id | Condition | Severity | Enabling tool |
|---|---|---|---|
| `perennial:prune:<fieldId>` | `lastPruneSeasonStartYear !== current dormant season` | `late > 30 ? 'high' : 'medium'` | `prune_perennial_block` |
| `perennial:thin:<fieldId>` | `lastThinYearIndex !== clock.yearIndex` | `late > 30 ? 'medium' : 'low'` | `thin_perennial_fruit` |
| `perennial:frost:<fieldId>` | `frostInjuryPct > 0` | `>=50 ? 'high' : 'medium'` | `prune_perennial_block` |
| `perennial:disease:<fieldId>` | `diseasePressurePct > 0` (inert, CH-04) | `>=50 ? 'high' : 'medium'` | `remove_perennial_block` |
| `perennial:harvest:<fieldId>` | bearing age, no real harvest, `day > thinEndDay` | `medium` | `harvest_perennial_block` |

Every alert carries `kind: 'event'`, `expectedWindow` (start/end day),
`nextOpenDay`, `nextOpenYearIndex` and `enablingTool`.

`perennialPaybackAlerts` (`src/farmbench/engine/observe-alerts.ts`) adds
`perennial:<fieldId>:payback` with `basis: 'advisory-projection'`,
`settlementInput: false` and a message comparing realizable value with
establishment cost.

## Observation wiring

- `buildObservation` → `buildObservationTail` → the alerts array spreads
  `perennialBlockAlerts(state)` and `perennialPaybackAlerts(state)`
  (`src/farmbench/engine/observe-views.ts`).
- `fieldDecisionProjection` attaches `perennialBlock` to each field observation
  (`src/farmbench/engine/observe-alerts.ts`) with `cropId`, `ageYears`,
  `yearsToBearing`, `bearingYearIndex`, `nextHarvestYearIndex`, `horizonYears`,
  `bearsWithinHorizon`, `cropLoadPct`, `targetCropLoadPct`, `trainingSystem`,
  `trainingSystemYieldFactor`, `chillRequiredHours`, `chillAccumulatedHours`,
  `bearing`, `netBookValueCents`, `structureValueCents`, `standHealthPct`,
  `diseasePressurePct`, `frostInjuryPct`, last prune/thin, prune/thin window
  booleans and next-open days, `pruneDue`, `thinDue`, `paybackYears`,
  `paybackBeyondHorizon`, `removal` preview, and `enablingTool: block.nextTool`.
- `get_field_status` (`src/farmbench/tools/registry/observability.ts`) includes
  `perennialBlock: perennialBlockView(state, field)` and
  `perennialQualityFactor`.
- `get_perennial_status` returns every block with its raw fields,
  `yearsToBearing`, `salvageValueCents`, `realizableValueCents`,
  `establishmentCostCents`, `paybackBeyondHorizon`, warning text, plus the alert
  count.

## Evidence matrix

| Aspect | Source symbol | Detail | Evidence |
|---|---|---|---|
| Prune alert | `perennialBlockAlerts` | id `perennial:prune:<fieldId>`, late>30 high | source-verified |
| Thin alert | `perennialBlockAlerts` | id `perennial:thin:<fieldId>`, late>30 medium | source-verified |
| Payback alert | `perennialPaybackAlerts` | advisory, not a settlement input | source-verified |
| Alert wiring | `observe-views` tail | spread into observation alerts | source-verified |
| Field view | `observe-alerts#fieldDecisionProjection` | age/load/windows/due/next tool | source-verified |
| Status tool | `get_perennial_status`, `perennialBlockView` | full block card | source-verified |
| Profiles tool | `get_perennial_profiles` | pre-commitment disclosure | source-verified |

## Findings

- CH-14 (Low): `nextWindowOpen` always returns the window start; when the window
  is currently open an alert reports `nextOpenDay` as the start (e.g. day 10
  reports 355), which reads as "closed".
- CH-13 (Low): the realizable value in `perennialPaybackAlerts` and
  `get_perennial_status` ignores the training-system yield factor.
- CH-04 / CH-05: the disease alert is inert and chill hours are advisory only.
