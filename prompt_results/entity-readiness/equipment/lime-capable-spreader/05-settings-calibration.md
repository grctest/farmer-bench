# Stage 5 — Settings and calibration: best and worst

**Status: Partially functional (source-verified).** There is no bogus overdue
spreader calibration interval: `CALIBRATION_KINDS` contains no `spreader`.
Calibration consequences are live for sprayer, planter/till and tyres. A
mis-set rate or overlap for the spreader is **visible before tonnage is consumed
for lime** (pre-consumption `expectedPhDelta` + `tonsPerAcre`), but the
**fertilizer** spreader uniformity is caller-claimed rather than derived from
condition (F01).

## Calibration authority

- `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`):
  `planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer,
  thermostat, milking_parlor, mower, baler, mulcher`.
- `CALIBRATION_INTERVAL_DAYS`: planter 365, sprayer 180, combine 365, tyres 365,
  cultivator_depth 365, irrigation 180, tmr_mixer 180, thermostat 180,
  milking_parlor 180, mower 365, baler 365, mulcher 365. No spreader entry exists,
  so no spreader can appear as an overdue calibration.
- `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts`)
  validates `kind` against `CALIBRATION_KINDS`, then against
  `calibrationKindsForMachine(machine, context)`; for the spreader row
  (`kind: 'spreader'`) the mapping returns `[]`, so a calibration request is
  refused `CALIBRATION_NOT_APPLICABLE` with `validKinds: []` and the reason
  "this implement has no calibration routine". Gated by `MACHINE_LAID_UP` and
  `FROZEN_GROUND`.
- Tyre pressure and width/rate arguments are present on work orders
  (`implementWidthM`, `speedKmh`, `tyrePressureKpa` via configure) and are
  derived from the catalog where published.

## `applyCalibrationConsequences`

- Runs every tick (`src/farmbench/engine/machinery-system.ts`, called in the
  machinery pass, always, on every phase). It handles:
  - uncalibrated `sprayer` → over-application cash waste + drift notice,
  - uncalibrated `planter` → population/emergence penalty persisted into the
    stand via `crop-completion`,
  - `till` → tyre/depth uplift,
  - soft tyres raised burn in the fuel draw.
- It does **not** have a spreader branch: a worn/uncalibrated spreader is not a
  calibration consequence; for fertilizer the penalty is chosen by the caller
  through `spreaderUniformityOutcome` (`plannedRateLbPerAcre`, caller
  `uniformityPct`, `wornSpreader`, `calibrationDaysAgo`). The helper's own doc
  says "Persisted machine condition (worn spreader, stale calibration) is the
  authority", yet `createFertilizerWorkOrder` never resolves `spreaderId` to a
  machine to read `condition` or `calibrationDays`. It is therefore
  caller-controlled (F01).
- Lime does not run `spreaderUniformityOutcome` at all; its rate response is
  fixed by `applyLime` and the persisted `tonsPerAcre`.

## Best / worst

- **Best:** clean tractor and spreader, operator with adequate skill, in-season
  weather, `incorporationPlanned: true` (full credit) on an acidic field,
  rate from `limeAdvice.tonsPerAcre`; response echoes `expectedPhDelta`.
- **Worst (visible):** for lime a mis-set rate shows up as a different
  `expectedPhDelta` and `tonsPerAcre` in the booking response before tonnage is
  consumed. For fertilizer a mis-set `uniformityPct`/`wornSpreader` is echoed
  back in `warnings`; a caller can hide a worn spreader by omitting the flag.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `calibrate_equipment`, `configure_machine` (tyrePressureKpa, implementWidthM), work-order setting args | source-verified |
| Reachable | `CALIBRATION_KINDS` has no spreader; `calibrationKindsForMachine` empty for spreader | source-verified |
| Executed | `applyCalibrationConsequences` called on every machinery tick | source-verified |
| Effective | spray/planter/till consequences persist; **spreader outcome not machine-derived** | source-verified |
| Observable | `CALIBRATION_NOT_APPLICABLE` carries `validKinds`; `warnings` on `fertilise_field`; `expectedPhDelta` on `apply_lime` | source-verified |
| Settled | planter population persists via crop completion; sprayer cash posts | source-verified |
| Repeatable | deterministic per tick | source-verified |

## Finding

**F01 (High):** `src/farmbench/engine/nutrient-timing.ts#spreaderUniformityOutcome`
plus `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` make
the worn-spreader rate penalty a caller claim. Fix: resolve the bound spreader
from `spreaderId`/`configuredAttachmentId` and derive `wornSpreader` and
`calibrationDaysAgo` from `machine.condition`/`machine.calibrationDays`; echo
caller values as `ignoredArgs`. Positive regression: condition 45 gives the 62%
uniformity band regardless of caller flags. Negative regression: passing
`wornSpreader: false` with a worn machine must not restore 95%.
