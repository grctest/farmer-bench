# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status`/`get_climate` give daily weather including tMax and
  humidity; `get_herd_status` publishes per-herd heat danger, welfare band,
  feed and water reserves, product units and the detailed herd view
  (`HerdDetailView`, `lat.md/tools.md#Observations`).
- `thermalBandsForDay(() => runWx)` derives the day's tMax/tMin bands and
  baseline mortality/health penalties from live weather.
- Housing/shelter state is persisted (`herd.shelterKind`) and exposed through the
  housing reads; mitigation tools are part of `manage_livestock`.

## Gaps for an agent

- The observation publishes a "heat danger" band, but not the numeric thermal
  load, the intake factor, or the mitigation relief actually applied, so the
  agent cannot compare heat pressure with cooling capacity as a number (Low).
- Shelter inventory is readable but the relief each shelter kind provides is
  engine-internal (Low).

## Verdict

**Exposed and functional**.
