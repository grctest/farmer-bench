# Stage 1 — Orientation (v4)

**Question:** can the agent see crop stage, buffers, wind, REI clocks and resistance before an application is rejected?

**Works now (engine).** `CROP_STAGE_LADDER`, `DRIFT_MIN_WIND_MPH`, `bufferMet`, `reiUntilTickFromHours` and resistance helpers exist in `src/farmbench/engine/application-constraints.ts`; the spray work-order tool derives a `sprayLegalContext` from state/caller (`src/farmbench/tools/registry-work-orders.ts:1070`).

**Still-open (F-03).** `buildObservation`/`observe-views.ts` publishes none of `distanceToWaterM`, `field.rei`, `sprayRateByProduct`, `sprayDamage` or resistance. The legal context that triggers blocks is supplied by the caller and hidden from a text-only agent. Source-verified, runtime not re-probed.

**Fix.** Add optional gate-input keys to observation/`get_field_status` and a `get_field_spray_conditions` read; see `findings-and-fixes.md#F-03`.
