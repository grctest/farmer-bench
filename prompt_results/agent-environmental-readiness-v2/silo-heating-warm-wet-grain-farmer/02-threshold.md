# Stage 2 — Threshold (grain vs oilseed gate from state)

## Scope

Does `siloHeatingRisk` apply the shared grain threshold and the lower oilseed threshold
from persisted lot state (not caller input)?

## What the docs promise

- `lat.md/crops.md#Yield and harvest` and `lat.md/crop-operations.md#Valuation and moisture`
  name `siloHeatingRisk` as the shared predicate and require the readout and settlement to
  score the same lot with the same handling profile.
- `lat.md/environmental-systems.md#Environmental readiness integration` binds the readout
  to persisted state rather than caller claims.

## What the code does

- `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_GRAIN_THRESHOLDS` (line 1181):
  `moisturePctAbove: 20`, `temperatureCAbove: 20`, `holdingHoursAbove: 24`.
- `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` (line 1194):
  `moisturePctAbove: 15`, `temperatureCAbove: 15`, `holdingHoursAbove: 12`, documented as a
  provisional estimate/low calibration.
- `siloHeatingRisk(moisturePct, temperatureC, hours, oilseed)` (line 1202) is strict `>`
  on all three gates and selects the oilseed table when the fourth argument is true.
- The oilseed flag comes from persisted lot state: the Night pass and the storage readout
  both pass `lot.storageQuality?.handlingClass === 'oilseed'`, and the observation slice
  also publishes `oilseed` and the applicable `siloHeatingThresholds` table.
- `siloHeatingRiskLots` (line 1232) and `SILO_HEATING_EVENT_PROPOSAL.rollRule` (line 1264)
  derive their gate fields from those same two constant objects, so any future event uses
  the same numbers.

## Runtime probe (fixed seed 1)

`probes/probe-orientation-threshold.seed1.ts` → `.out`:

- Direct predicate:
  - grain at 22% / 25 C / 30 h → `true`
  - grain at 20% / 20 C / 24 h → `false` (gates are strict `>`)
  - grain at 20.1% / 20.1 C / 24.1 h → `true`
  - oilseed at 18% / 18 C / 18 h with the oilseed flag → `true`; with the grain flag → `false`
- From the lot state (`get_storage_status` and `get_observation`):
  - the corn lot at 22%/25 C/30 h reports `siloHeatingThresholds` = the grain table;
  - the canola lot at 18%/18 C/18 h reports `oilseed: true` and `siloHeatingThresholds` =
    the oilseed table, and `siloHeatingRisk: true`.
- `probes/probe-night-loss.seed1.ts` → `.out`: the canola lot at 18%/18 C/18 h fired the
  Night loss (2 bu heating loss, `SILO_HEATING` notice, `heating` ledger 1,000c), proving the
  oilseed gate is the one used by settlement too.

## Findings

- The threshold path works: grain and oilseed differ, and the flag comes from lot state.
- `siloHeatingRiskLots` is a test-only helper (no production caller); its interface takes a
  single `grainTemperatureC` for the whole inventory, so it would ignore per-lot recorded
  temperatures if wired. See F-07.
- `SILO_HEATING_EVENT_PROPOSAL` copies no literals (it references the threshold objects), so
  a future event cannot disagree with the notice; the proposal is still unwired (F-04).

## Outcome

**Works** — the shared grain gate and the lower oilseed gate are applied from lot state in
the readout, the Night loss and the proposal.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`
- Probes: `probes/probe-orientation-threshold.seed1.ts` / `.out`,
  `probes/probe-night-loss.seed1.ts` / `.out`
- Outcome: **pass**
