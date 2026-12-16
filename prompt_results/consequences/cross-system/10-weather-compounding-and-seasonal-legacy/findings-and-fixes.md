# Findings and fixes - weather compounding and seasonal legacy

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `crops/` and `equipment/` audits are historical only. Nothing to mark resolved.

## F-10-01 - Medium - live hazard bands are opt-in, so default runs can fire extremes off-band
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/run-config.ts#liveHazardTriggersEnabledFor` (`config?.liveHazardTriggersEnabled === true`); `src/farmbench/engine/events.ts#createEventSystem` (checks `heatDomeLiveBand` July-only and `DERECHO_LIVE_WIND_BAND_MPH` only when the flag is set, lines around 771-826); `src/farmbench/engine/run-config.ts#resolveRunConfig` stamps the key only when the selection sets it true.
- **Persisted before/after**: without the flag, a heat-dome arm can persist in a non-July month and a derecho can persist below the provisional wind band; the event record and its magnitude then settle normally (`src/farmbench/engine/events-breadth.ts#eventMagnitude`).
- **Ledger/NAV effect**: losses are priced from a severity the physical band would not allow - a realism mispricing, not a cash mint.
- **Exact fix**: enable live hazard bands by default in `resolveRunConfig` (the bands are provisional but already published), or derive them from the event's own catalog trigger instead of a caller flag.
- **Negative regression**: default config, arm a heat dome in a non-July month -> refused, no active event, no loss.
- **Positive regression**: July hot-day streak -> heat dome arms and settles once.

## F-10-02 - Low - declared extreme triggers are unreachable and published as aspirational
- **Evidence class**: committed-artifact (`lat.md/weather.md`), consistent with `src/farmbench/engine/calibrated-weather.ts#aspirationalExtremeIds`/`#extremeTriggerBasis` cited there.
- **Where**: `CALIBRATED_EXTREMES` entries for derecho (75 mph) and heat dome (35 C for 5 July days).
- **Effect**: an agent reading the declared trigger would over-estimate exposure; the readout discloses `aspirational` and the live band only when asked.
- **Exact fix**: keep the declared metadata but always publish the live band beside it in `get_extreme_outlook`, or recalibrate the live generator to reach the declared band.
- **Negative regression**: `get_extreme_outlook` without the opt-in must still name which trigger is aspirational.
- **Positive regression**: with `includeDeclaredTrigger`, both declared and live bands appear and never contradict.
