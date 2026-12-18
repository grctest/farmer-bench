# Stage 4 — Noisy fidelity

**Verdict: PARTIAL.** Noise is deterministic, seed-addressed and value-only for ids and record counts, but it creates contradictory copies of the same quantity inside one view (FB-09) and is applied before delta computation, so delta mode reports noise as change (FB-10). Two perturbed bands are not documented.

## What the docs promise

`lat.md/providers.md#Fidelity and perturbation`: `noisy` "rescales field soil water (±8%), GDD (±3%) and herd health (±3 points) with seed-addressed noise and may add an ambiguous alert". The perturbation must change what the model sees, never canonical state.

## What the code does

`src/farmbench/runner/observability.ts#applyObservability` (noisy branch, lines 196–211):

- `#transformFields` rescales `soilWaterMm` by ±8%, `soilTemperatureC` by ±1 °C and `gddAccrued` by ±3%.
- `#transformHerds` rescales `healthPct` by ±3 points and `feedReserveKg` by ±5% (floored at zero).
- `#ambiguousAlerts` appends `observability:ambiguous-alert` when a 50% hash draw lands.
- It adds `observability {level:'noisy', reportKey, notes}`.

Every draw is `#unitDraw` → `canonicalHash({observability: key})`; the key includes the run seed, year, run day, phase and tick, so values are stable within a tick and change across ticks. No engine RNG stream is consumed and no state is written. Ids, `head`, `fieldCount`, `workOrderCount`, `noticeCount` and array lengths are unchanged except for the documented synthetic alert.

`#applyAgentObservability` (noisy branch) rescales object-valued numbers whose key is in `NOISY_NUMERIC_KEYS`; primitive array entries are only rescaled when `noisyScalars` is set, and the dispatcher never sets it (`dispatcher-transcript.ts` lines 72–80).

**Live-caller chain:** `runProviderDay` → `buildDayPrompt` → `applyObservability`; `invokeTool` → `invokeToolDispatch` → `observationWithSessionContext` → `applyAgentObservability`.

## Defects

### FB-09 (Medium) — one view carries two different values for the same quantity
`buildObservation` derives nested copies from the same herd/field record before the fidelity transform runs:

- `src/farmbench/engine/observe.ts#buildObservation` (herd loop, lines ~4443–4480) calls `src/farmbench/engine/observe-views.ts#herdDetailView` on the unperturbed herd and stores it as `herd.detail`. `transformHerds` then changes top-level `healthPct` and `feedReserveKg` but spreads `detail` unchanged, so `herd.healthPct ≠ herd.detail.healthPct` and the same for `feedReserveKg`.
- `buildObservation` copies zone-level `soilWaterMm`/`gddAccrued` (`field.zones[]`, lines ~4418–4441). `transformFields` changes only the field-level values, so `field.soilWaterMm ≠ field.zones[i].soilWaterMm` and `field.gddAccrued` disagrees with its zones.

An agent comparing the aggregate with the detail sees a contradiction that is an artifact of the perturbation, not farm truth. In addition, `soilTemperatureC` (±1 °C) and `feedReserveKg` (±5%) are perturbed without appearing in the providers.md contract.

### FB-10 (Medium) — delta mode is computed after projection, so noise appears as change
`src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` projects the current observation and then calls `observationDelta(previousProjected, projected)` (lines 91–97). Because the noisy key includes the tick, every phase the noise re-rolls and `optionalChanges` reports every perturbed field/herd as changed, even when the underlying state did not move; a real small change can also be masked by a larger noise swing in the opposite direction. The same ordering makes `missing` omissions appear as `removedIds` and `noticeCountDelta` changes. The baseline stored in `LAST_PROJECTED_OBSERVATION` is the projected view, not raw truth.

**Fix:** store the raw observation as the delta baseline, compute the delta on raw views, and project the delta afterwards (or tag changes with a `fidelity` basis). For FB-09, perturb the source record before deriving `detail`/`zones`, or rewrite every copy with the same draw; document or drop the temperature/feed bands.

## What works

- Ids, head counts, record counts and array lengths survive noise (apart from the documented ambiguous alert).
- The noise is deterministic for a given seed/coordinate and never consumes a simulation RNG stream.
- Nothing is written back to farm state, so settlement is untouched (see stage 7).
