# Stage 1 — Orientation (pre-Night storage readout)

## Scope

Before the Night pass, can an agent see each grain/oilseed lot's moisture, grain
temperature, wet-holding hours and the silo-heating flag through the public tool surface?

## What the docs promise

- `lat.md/crops.md#Yield and harvest` and `lat.md/crop-operations.md#Valuation and moisture`
  state that `get_storage_status` publishes the grain temperature behind each heating
  estimate (the lot's recorded `grainTemperatureC`, otherwise the labelled provisional
  assumption, never day air temperature) and that the observation raises storage alerts.
- `lat.md/machinery-labor.md#Machinery, labor, and stores` describes the storage gates and
  the state-derived readouts.
- `lat.md/environmental-systems.md#Environmental readiness integration` places the
  environmental readouts on `buildObservation` and `environmentalReadinessAlerts`.

## What the code does

- `src/farmbench/tools/registry/observability.ts#getStorageStatus` (tool
  `get_storage_status`, line 247) calls `preSaleStorageRiskView` per lot with the recorded
  `grainTemperatureC` or `PROVISIONAL_WARM_GRAIN_TEMP_C` (25, line 242) and publishes
  `grainTemperatureC`, `grainTemperatureSource` (`lot_reading` | `provisional_assumption`),
  `grainTemperatureIsEstimate`, `provisionalGrainTemperatureC`, `grainTemperatureBasis`,
  `equilibriumMoisturePct`, and per-lot `moisturePct`, `wetHoldingHours`,
  `wetHoldingLimitHours`, `siloHeatingRisk`, `oilseed` and `status`.
- `src/farmbench/engine/observe-views-slices.ts` builds the `storage` slice of
  `get_observation`: every stored lot row carries `moisturePct`, `grainTemperatureC`,
  `wetHoldingHours`, `wetHoldingLimitHours`, `siloHeatingRisk`, `oilseed`,
  `siloHeatingThresholds` and `enablingTool` (lines 322–330 and 497–516); every structure row
  carries `riskSummary.heating` and `status: 'heating'` (lines 236–260).
- `src/farmbench/engine/drying.ts#grainStorageRiskReadout` computes the same
  `siloHeatingRisk` predicate the Night pass uses, with the same 25 C default.

## Runtime probe (fixed seed 1)

`probes/probe-orientation-threshold.seed1.ts` → `.out` created four lots (wet grain,
unmeasured grain, borderline oilseed, dry control) and called `get_storage_status` and
`get_observation` on seed 1 at day 1 morning (before any Night pass):

- `get_storage_status` → `OK`, four lot rows with `moisturePct`, `wetHoldingHours`,
  `wetHoldingLimitHours`, `siloHeatingRisk`, `grainTemperatureC`,
  `grainTemperatureSource`, `grainTemperatureIsEstimate` and `status`.
  - `LOT-GRAIN-WET` (22% moisture, 25 C, 30 wet hours): `siloHeatingRisk: true`, `status: "heating"`.
  - `LOT-GRAIN-UNMEASURED`: `siloHeatingRisk: true`, `grainTemperatureC: 25`,
    `grainTemperatureSource: "provisional_assumption"`, `grainTemperatureIsEstimate: true`.
  - `LOT-OILSEED` (18%, 18 C, 18 h): `siloHeatingRisk: true`, `oilseed: true`,
    `status: "heating"`.
  - `LOT-DRY`: `siloHeatingRisk: false`, `status: "dry_safe"`.
- `get_observation` → `OK`, `storage.lots` exposes all four lots with the fields above plus
  `siloHeatingThresholds` and `enablingTool: "manage_storage"` for heating lots; the shared
  bin's structure row shows `status: "heating"` with `riskSummary.heating: true`.
- Gap observed: the observation lot slice omits `grainTemperatureC` entirely for the
  unmeasured lot and does not publish a temperature source, yet still reports
  `siloHeatingRisk: true`. An agent reading only `get_observation` cannot tell whether that
  flag came from a real sensor shadow or from the 25 C provisional assumption.

## Outcome

**Works** for exposure of moisture, temperature (when recorded), wet-holding hours and the
heating flag on both readouts, with one disclosure gap (`get_observation` does not label the
provisional temperature source) — see F-05 in `findings-and-fixes.md`.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-orientation-threshold.seed1.ts` / `.out`
- Outcome: **pass (with disclosure gap F-05)**
