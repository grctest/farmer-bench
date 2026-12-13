# Stage 6 - Differential harvest

Goal: the agent can sequence fields differently and see yield and moisture settle
according to each field's microclimate.

## What works

- Harvest is a per-field work order (`create_harvest_work_order` /
  `harvest_field` in `tools/registry-work-order-harvest.ts`), so the agent can choose the
  order. Zoned harvest fans out per zone with separate gates.
- Harvest moisture settles per field: `crop-completion-harvest.ts#applyHarvestCompletion`
  resolves the field's drydown rate and stores the resulting moisture on the lot; the
  zoned path (`crop-zone-commit.ts#applyZoneDECommit`) does the same per zone.
- Yield differentiates through the hail multiplier in `agronomy.ts` and through the
  frost-adjusted stand quality from `settleFieldWeatherAndSoil`; a field in a hail swath
  with a 1.45 multiplier loses more than a sheltered one under the same storm.
- Harvest summaries persist per field/crop-year (`harvest-summary.ts#upsertHarvestSummary`)
  so the agent can compare realized moisture, grade and net across fields afterwards.
- The harvest frost gate is exposed with an override and a bounded quality risk
  (`FROST_RISK`, persisted `frostQualityRisk`), so a frosty booking is a priced decision
  rather than a silent one.

## What is broken or missing

- Sequencing changes moisture and hail/yield settlement, but not the frost verdict: the
  gate is computed from regional `dailyWeather`, so two fields with different frost
  pockets are warned identically (FMC-01). An agent cannot use the frost gate to decide
  which field to cut first.
- Fields without an explicit profile (all acquired fields) have neutral drydown and hail
  multipliers until the agent sets them, so "sequence by microclimate" first requires a
  manual profile pass (FMC-02).
- The harvest moisture window uses regional weather (FMC-08), so sequencing by field is
  driven by the rate override alone, not by the field's actual rain/temperature series.
- No runtime probe was authorized; whether the settled difference is economically
  material in a full year is **not re-probed**.

## Evidence

`src/farmbench/tools/registry-work-order-harvest.ts` (harvest creation, frost gates
535-567 and 876-906),
`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (480-600),
`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (325-350),
`src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`.
