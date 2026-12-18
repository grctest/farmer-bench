# Stage 1 — Orientation

Question: does the agent see bin moisture, temperature, dust-fire score, spoilage state and the
entry gates before it acts?

## What works

- **source-verified** `get_storage_status` (`src/farmbench/tools/registry/observability.ts:234-398`) publishes per-lot moisture, wet-holding hours and limit, mycotoxin index, silo-heating flag, next-day spoilage, sample-grade suspicion and aeration equilibrium. The grain temperature is the lot's recorded `grainTemperatureC` or the labelled 25 C assumption (`PROVISIONAL_WARM_GRAIN_TEMP_C`, lines 232, 285-298), never the day's air temperature.
- **source-verified** `get_bin_safety_status` (`src/farmbench/tools/registry/infrastructure.ts:508-588`) publishes the current entry verdict and reasons, the resolved oxygen/harness/observer sources, and per-lot `binDustFireRisk`, `advisory`, `lossRisk` and wet-holding state.
- **source-verified** the storage observation slice (`observe-views-slices.ts:99-279`) publishes structure occupancy, prep freshness, per-structure `riskSummary` (heating, sample-grade, wet holding), per-lot `mycotoxinRiskIndex`, `siloHeatingRisk` and `sampleGradeSuspected`, and `observe-views.ts:2917-2932` adds a farm-wide `binDustRisk` list.
- **source-verified** the saleable-lot slice shows the raw grade and the authoritative `spotQuoteCentsPerUnit` beside it (`observe-views.ts:1266-1364`).

## Gaps

- `binDustRisk` is computed with the day's weather `tMaxC` (`observe-views.ts:2922-2926`), not the lot's grain temperature, and has no `lossRisk` or enabling tool; it also has its own hard-coded 40 threshold. See L6 and M2.
- The dust load used by the Night explosion (`infrastructure-assets.ts#storageDustStatus`) is not published on any read path; the storage structure rows have no dust field. See H2.
- No read exposes `binEntries` history, so past entries and denial reasons disappear after the immediate result. See L2.
- `binDustRisk` is uncapped over all inventory lots, and the storage lot slice shows a 25 C-derived risk without a basis label. See L7.

## Fix

- One temperature authority for every readout (`lotGrainTemperatureC`), with a basis field on each row.
- Publish `storageDustStatus` and recent `binEntries` through `get_bin_safety_status`, and cap `binDustRisk`.
