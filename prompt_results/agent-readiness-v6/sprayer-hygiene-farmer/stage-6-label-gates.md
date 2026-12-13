# Stage 6 - Label gates

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `spray_field` (`src/farmbench/tools/registry/field-work.ts:...`) |
| Phase | `M/A/E` |
| Handler | `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1790-...`) |
| Label authority | `CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `LABEL_VIOLATION_CODE`, `CROP_STAGE_LADDER`, `stageAllowed`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`, `RESISTANCE_SAME_MODE_TRIP` (`src/farmbench/engine/application-constraints.ts`) |
| Blocking taxonomy | `applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`, `BLOCKING_LABEL_REASONS`, `isBlockingLabelReason` (`src/farmbench/tools/work-order-label-checks.ts:276-313`) |
| Resistance tool gate | `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work-resistance.ts:118`), called at `field-work.ts:417` |
| Drift | `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1624`), `sprayDriftDecision` (`application-constraints.ts`), used at `crop-operations.ts:1040` |
| Completion | `applySprayWorkOrder` (`crop-operations.ts:1327-1367`) with contamination/residue writes |
| Inventory | spray requires matching `L` lots; missing returns `QUEUED` with `enablingTool: order_input` (`registry-work-orders.ts:1988-2020`) |

## Gates traced

- **Rate:** over-rate is priced (standard) or refused (strict)
  (`work-order-label-checks.ts:291-313`).
- **Crop/stage:** `CROP_UNLABELED` and `STAGE_CUTOFF` are checked against the
  persisted stand stage (`work-order-label-checks.ts:130-180`).
- **Drift/buffer/wind:** weather-derived wind and drift deposition with the
  neighbour geometry; `BUFFER` is blocking, `WIND_SPEED`/`DRIFT_OFF_TARGET` are
  priced in standard runs.
- **REI/PHI/plant-back:** blocking (`BLOCKING_LABEL_REASONS`), persisted on the
  effect and enforced at harvest/sale.
- **Resistance:** same-mode streak raises resistance; `sprayThresholdBlock`
  refuses at the trip threshold.
- **Advisory priced violations post once:** violation records are appended per
  order (id-keyed by order/date).
- **Later creation/activation failure restores pristine state:** refusal
  returns the input state before inventory reservation.

## Findings

- **S36-R5 (Low):** the label checker resolves weather with
  `dailyWeather(seed, day)` (`work-order-label-checks.ts:127-131`), which
  ignores the run climate and year index (`src/farmbench/engine/weather.ts:374-395`),
  while other field paths use `weatherForRunDay`. In a non-normal climate or
  after year 1 the wind/temperature a label decision sees can differ from the
  run's weather.

## Stage verdict

**Fully functional (source-verified)** for the blocking taxonomy and
state-derived gates, with a weather-source drift at multi-year scale.
