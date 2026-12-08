# Verification — silo-heating warm-wet-grain farmer

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**. No dispatcher probe authorized.

## What was verified

- Shared grain and oilseed gates: `src/farmbench/engine/storage-logistics.ts:998-1041`.
- Oilseed flag reaches every live caller: `market-system.ts:557`,
  `drying.ts:1372`, `infrastructure-assets.ts:2808`.
- Night bushel loss is real, not notice-only: `market-system.ts:571-597`.
- Notice realized loss derives from the same bushels: `market-system.ts:581-595`.
- Readout publishes moisture, wet hours, limit and heating flag:
  `observe-views-slices.ts:167-211`.
- `siloHeatingRiskLots` has no live caller: grep shows only the definition and
  a unit test reference.

## What was not verified

- Fixed-seed warm-wet vs aerated counterfactual (no runtime).
- Whether the proposed event would roll if implemented.

## Queries run

- `siloHeatingRisk|siloHeatingLossBu|SILO_HEATING_OILSEED_THRESHOLDS|siloHeatingRiskLots`
- `PROVISIONAL_WARM_GRAIN_TEMP_C`
- `silo_heating` (in `*.ts` and `*.json`)
- `grainTemperatureC`
- `wetHoldingHours\s*[:=]`

## Evidence summary

Threshold and Night-loss stages are fully functional. Orientation, mitigation
and the event half of profit are partial. The oilseed-gate caveat from the prompt
is stale; the temperature hardcode is real.

## Enhancement pass

Re-verified against current source (read/grep only, no runtime):

- Heating gate and loss: `src/farmbench/engine/storage-logistics.ts:998-1041`
  (`siloHeatingRisk`, shared grain/oilseed thresholds), `:1048-1073`
  (`siloHeatingRiskLots`), `:1091-1112` (event proposal), `:1120-1130`
  (`SILO_HEATING_LOSS_RATE_PER_DAY`, `siloHeatingLossBu`).
- Night loss and notice: `src/farmbench/engine/market-system.ts:436-649`
  (25 C constant at `:458`, predicate at `:549-558`, bushel/value debit and
  `SILO_HEATING` notice at `:571-596`, ledger posting at `:630-648`).
- Co-storage contagion: `src/farmbench/engine/infrastructure-assets.ts:2793-2837`.
- Readout: `src/farmbench/engine/observe-views-slices.ts:94-211` and
  `src/farmbench/engine/drying.ts:1340-1419`.
- Grain aeration: `src/farmbench/tools/registry/storage.ts:1226-1274` and
  `src/farmbench/engine/drying.ts:1703-1839` (`aerateGrainLot` lowers
  `moisturePct`).
- Root-cellar ventilation: `src/farmbench/engine/state/storage-state.ts:260-265`.
- Design docs: `lat.md/crops.md`, `lat.md/machinery-labor.md`,
  `lat.md/weather.md`, `lat.md/environmental-systems.md` via scoped grep.

Queries used (grep tool, scoped to `src/farmbench`): `siloHeatingRiskLots`,
`SILO_HEATING_EVENT_PROPOSAL`, `siloHeatingRisk`, `siloHeatingLossBu`,
`SILO_HEATING_OILSEED_THRESHOLDS`, `PROVISIONAL_WARM_GRAIN_TEMP_C`,
`silo_heating`, `grainTemperatureC`, `ventilationOn`, `aerat`, `applyStorageCombustionNight`.

What could not be re-verified: the fixed-seed warm-wet vs aerated NAV
counterfactual (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary: all material enhancement claims source-verified with
file:line; no committed-artifact, runtime-probed or historical claims added.
