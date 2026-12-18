# Stage 2 — Stop rules

Question: does rain or wind genuinely trigger a mid-job stop?

## What works

- **source-verified** `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop`
  (`:245-257`) resolves field-local weather through
  `fieldWeather(dailyWeather(seed, day), seed, fieldId, day)` and returns
  `windKph: windMs * 3.6` plus `precipMm`.
- **source-verified** `#sprayStopBreach` (`:260-277`) returns `breached` with reasons `wind`
  when `windKph > rule.windKphMax` and `rain` when `precipMm > rule.rainRisk`; a ticket with
  no stop rule never breaches.
- **source-verified** the comparison uses the seeded weather, not a caller reading, and the
  same helper feeds the scheduler pause (`src/farmbench/engine/scheduler/index.ts:630-637`),
  completion pricing (`src/farmbench/engine/crop-operations.ts:1228-1245`) and the preview
  tool (`src/farmbench/tools/registry/observability.ts:2857-2864`).

## Gaps

- **source-verified** the comparison is against the day's *total* precipitation and wind, not
  the conditions during the hours worked; a morning pass and a night pass on one day get
  identical values (F6).
- **source-verified** the weather is resolved from `dailyWeather` without the climate regime
  and without the field's persisted microclimate profile, while field status uses
  `weatherForStateRead` and the label gate uses `sprayDecisionWeather`
  (`src/farmbench/engine/weather.ts:2052-2182`, `:991-...`;
  `src/farmbench/engine/crop-operations.ts:848-860`). Wet/cool regimes raise wind 15–20 %
  and a persisted elevation changes precipitation up to ±50 % (N4).
- **source-verified** the rule is optional ticket metadata, so omitting it removes the whole
  stop/breach path; no label-derived default cutoff exists
  (`src/farmbench/engine/spray-ticket-terms.ts:264-265`, `:434-475`; N8).
- **source-verified** the preview tool returns the formatted rule and breach reasons but not
  the observed wind/precipitation values, so the margin over the cutoff is hidden
  (`src/farmbench/tools/registry/observability.ts:2865-2894`; N10).
- **source-verified** there is no soil/leaf-wetness, temperature or inversion stop; only wind
  and rain.

## Fix

- Resolve stop weather through the same authority as field status (`weatherForField` with
  `seed`, `climate`, `yearIndex`, `day` and the field profile).
- Resolve at the pass phase/round rather than the day total.
- Derive a default stop rule from the label when the ticket omits one.
- Publish observed values versus cutoffs in the preview.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = none (static audit).
