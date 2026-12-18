# Stage 1 — Orientation

**Question.** Does the batch readout expose readiness, night temperature and the planting window
before hand-off?

**Intended behavior (docs).** `lat.md/crops.md#Tillage strategy and field plans` says a ready batch
can plant a selected field, that cell count is compared with target population, and that a bound
order retains a batch snapshot. `lat.md/crops.md#Greenhouse climate and IPM` says batch health and
actionable alerts are exposed on the greenhouse status and farm observation. `lat.md/weather.md#Daily
weather` defines the seeded daily minimum that backs the cold preview.

## What works (source-verified)

- **Batch record is fully readable.** `src/farmbench/engine/transplants.ts#TransplantBatchState`
  carries `cropId`, `cells`, `healthPct`, `readyYearIndex`/`readyDay` and
  `readyThroughYearIndex`/`readyThroughDay`. `raiseTransplants` (`#raiseTransplants`, lines 224–340)
  persists it with a monotonic `TRANS-<year>-<n>` id, charges `cells × costPerCellCents`, and enforces
  the protected-structure requirement (`TRANSPLANT_REQUIRES_NURSERY`, enabling tool
  `manage_greenhouse action=enable`), quantity bounds and record cap.
- **Nursery card publishes the lens's three inputs.** `src/farmbench/engine/observe-views.ts`
  (`transplantView`, lines 5899–6029) publishes per batch: `readyNow`, `daysToReady`,
  `windowDaysRemaining`, `healthPct`, `nightMinC`, `nightWeatherFactor`,
  `expectedEstablishmentPct`, and `frostGated` / `frostRequiresOverride` / `frostFailedStandRisk`
  from `#frostPlantingGate`. A top-level `nightMinC`/`weatherFactor` and an `establishmentBasis`
  string are also published.
- **The card compares tonight with warmer nights.** `#TRANSPLANT_WINDOW_FORECAST_DAYS = 6` and
  `#transplantNightForecast` produce seven night rows (offsets 0–6) with `nightMinC`,
  `weatherFactor` and `expectedEstablishmentPct` from the same formula as the hand-off preview, so
  an agent can wait for a warmer night.
- **Alerts name the next action.** `#transplantAlerts` emits ready / near-ready / expired / low-health
  alerts with `enablingTool` of `plant_transplants`, `raise_transplants` or
  `manage_greenhouse action=climate`; the view caps them at eight with deadline stamps.
- **Tools are exposed and survive prompt truncation.** `raise_transplants` (order 153) and
  `plant_transplants` (order 154) are registered in
  `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, assembled
  into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:196`), phase `'M/A/E'`, and listed in
  `src/farmbench/providers/prompt.ts#EXPANSION_TOOL_NAMES` so they are not cut from a long-context
  prompt. `src/farmbench/tools/registry/greenhouse.ts:255–269` also publishes `transplantBatches`
  and `transplantAlerts` on `manage_greenhouse action=status`.

## What is broken or missing for an AI agent

- **Advisory/authoritative disclosure drift.** The card label is
  `'seeded night minimum times batch health; an estimate, never a settlement input'`
  (`observe-views.ts:5928–5929`), but `effectiveFactor` is literally what `useTransplantBatch`
  banks as `transplantHealthPct` and what settlement multiplies into population. An agent told it is
  "never a settlement input" may reasonably ignore the only cold signal that reaches yield.
- **Regional night, not field microclimate.** `transplantEstablishmentPreview` reads
  `weatherForRunDay({ seed, day, yearIndex })` with no `climate`, `climateCatalog`, `events` or field
  profile, so a frost pocket on the destination field is not reflected in the card's cold number. The
  separate `frostAdjustedForecastMinC(field, ...)` gate does apply `frostBufferC(field)`, which means
  the card's `frostGated` flag can disagree with the work-order gate (see Stage 2 / F6).
- **No yield/grade translation on the card.** `expectedEstablishmentPct` is a percent, not an
  expected yield or cash delta, so the agent cannot rank a warm night by profit without doing the
  arithmetic itself.

## How to fix

- `src/farmbench/engine/observe-views.ts#buildObservation` (`transplantView`): replace the
  `establishmentBasis` string with one that states the number is a *settlement preview* for the
  hand-off day; add `expectedYieldDeltaPct` and `bestWindowYieldDeltaPct` derived from the existing
  establishment formula.
- `src/farmbench/engine/transplants.ts#transplantEstablishmentPreview`: accept an optional field
  profile (or call `weatherForStateRead` with `state.climate`/field) so the night minimum matches the
  destination field's frost exposure, and route both the card and the hand-off through the same read.
