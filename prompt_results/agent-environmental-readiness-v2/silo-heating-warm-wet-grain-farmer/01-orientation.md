# Stage 1 — Orientation: can the agent see moisture, temperature, wet-holding hours and the heating flag before Night?

**Question (prompt §3.1):** does the storage readout expose lot moisture, temperature,
wet-holding hours and the heating flag before the Night pass?

**Answer: yes through the dedicated read tool; only partially through the compact
per-round observation.** The heating flag is always visible, but the *assumed* 25 °C that
drives it is disclosed only by the dedicated tool, not by the default observation.

## What works

- The dedicated read tool `get_storage_status`
  (`src/farmbench/tools/registry/observability.ts#get_storage_status`, order 1.4, `phase:
  '*'`, `readOnly: true`) publishes, per grain/oilseed lot:
  - `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`,
    `nextDaySpoilagePct`, `siloHeatingRisk`, `sampleGradeSuspected`, `status` (with
    `status: 'heating'` when the predicate fires) — all built by
    `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (1755–1844) via
    `preSaleStorageRiskView`.
  - `grainTemperatureC` and `grainTemperatureSource`, where the source is
    `'lot_reading'` when `lot.grainTemperatureC` is finite and
    `'provisional_assumption'` otherwise, plus `grainTemperatureIsEstimate: true` in the
    latter case (observability.ts:278–298).
  - `provisionalGrainTemperatureC: 25` and `grainTemperatureBasis` describing the
    labelled assumption; the day's air temperature is used only for the aeration
    `equilibriumMoisturePct`, never as the grain temperature (observability.ts:382–387).
  - Caller-supplied `grainTemperatureC` is rejected as an `ignoredArgs` echo
    (observability.ts:385–387), so an agent cannot forge a cool reading.
- The compact observation (`src/farmbench/engine/observe-views-slices.ts#grainStorageView`,
  wired into `observe-views.ts#buildObservation` at line 5341) exposes per-structure
  `riskSummary.heating`, `wetHolding`, `sampleGradeSuspected` (155–163) and per-lot
  `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`,
  `siloHeatingRisk`, `oilseed`, and an enabling tool of `manage_storage` when at risk
  (200–261). It is available in every phase, so the agent can ground itself before Night.
- The predicate is a public helper: `siloHeatingRisk` is exported from
  `src/farmbench/public/engine.ts#siloHeatingRisk`, `public/engine-markets.ts`, and pinned in
  `api-manifest.json`.
- The heating notice's enabling tool resolves to a live tool:
  `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` maps `SILO_HEATING →
  manage_storage` (line 4445), and `manage_storage` is registered
  (`src/farmbench/tools/registry/storage.ts#storageToolEntries`, order 25, `M/A/E`).

## What is broken or missing for the agent

- **The compact observation hides the temperature basis.** `grainStorageView` publishes
  `grainTemperatureC` only when the lot has a recorded value
  (`...(lot.grainTemperatureC === undefined ? {} : { grainTemperatureC: ... })` —
  observe-views-slices.ts:203–205). It does **not** publish `grainTemperatureSource`,
  `grainTemperatureIsEstimate`, or `provisionalGrainTemperatureC`. So an agent reading the
  default per-round observation sees `siloHeatingRisk: true` but cannot tell that the flag
  was produced by an assumed 25 °C rather than a probe. It must make an extra
  `get_storage_status` call to learn the basis. This is an observability seam, not a
  settlement bug — the dedicated tool is correct.
- **Two duplicated provisional constants.** `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C
  = 25` (line 232) and `market-system.ts#PROVISIONAL_GRAIN_TEMPERATURE_C = 25` (line 1001)
  are separate literals. They agree today, but a future edit to one would make the
  advertised basis disagree with the Night predicate — exactly the "notice and loss
  predicate cannot disagree" concern the prompt asks us to check.

## Fix (file/symbol level)

1. In `src/farmbench/engine/observe-views-slices.ts#grainStorageView` lot rows (203–205,
   247–261), always include `grainTemperatureC` and add
   `grainTemperatureSource` / `grainTemperatureIsEstimate` from the same resolver used by
   `get_storage_status`, so the heating flag in the compact view carries its basis.
2. Collapse `PROVISIONAL_WARM_GRAIN_TEMP_C` and `PROVISIONAL_GRAIN_TEMPERATURE_C` into a
   single shared constant imported by both `market-system.ts` and
   `tools/registry/observability.ts` (and used by `observe-views-slices.ts`), keeping one
   authority for the assumed temperature.

## Design-doc anchors

- `lat.md/crop-operations.md#Hauling and storage` — the storage readout is documented to
  publish the grain temperature behind each heating estimate, labelled
  `provisional_assumption` when absent. Verified for `get_storage_status`; not yet for the
  compact observation.
- `lat.md/machinery-labor.md#Fuel and logistics` — produce-storage capacity is distinct
  from the confined-space bin-entry procedure.
- `lat.md/weather.md#Daily weather` — ambient warmth is the exogenous driver; the tool
  correctly refuses to substitute the day's air temperature for grain temperature.
