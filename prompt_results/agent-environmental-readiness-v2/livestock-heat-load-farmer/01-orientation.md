# Stage 1 - Orientation

## What works (source-verified)

- Daily weather (tMax, tMin, humidity, wind, rain) is available through the
  observation, `get_field_status` and `get_climate`
  (`src/farmbench/engine/observe-views.ts#projectWeatherView`, 2248-2349); the
  weather view also publishes the heat-dome armed flag, hot-day streak and the
  summer heat-spike probability band (`2330-2344`).
- `get_herd_status` publishes a per-herd thermal block: `thi`, `windChillC`,
  `heatDanger`, `coldDanger`, `heatThreshold`, `coldThreshold` and
  `shelterKind` (`src/farmbench/tools/registry/foundation.ts:590-614`).
- Herd rows in the observation carry `thi`, `heatDanger`, `thermalThreshold`,
  `windChillC`, frozen-water share and cold-wet risk
  (`observe-views.ts:4153-4232`).
- Heat-window alerts exist for broilers (3-day, 32 C) and feedlot pens (5-day,
  35 C) with enabling tool hints (`observe-alerts.ts:3102-3157`).
- Shelter inventory is persisted (`herd.shelterKind`, housing kind) and the
  mitigation actions are part of `manage_livestock` (`action=shelter`,
  `action=microclimate`); dairy tank cooling is in `manage_dairy`.

## Gaps for an agent

- The observation publishes a band and a THI, not the applied intake factor,
  thermal load or the mitigation relief actually received, so heat pressure
  versus cooling capacity cannot be compared as numbers (M6).
- The heat-dome readout advertises an armed dome but the herd thermal block is
  computed from weather that omits the dome's tMax uplift (H1).
- No pre-warning exists for the fertility heat band, which starts at 27 C, well
  below the 32 C danger band (M3).

## Verdict

**Exposed and mostly observable**: daily heat pressure is readable, but the
numbers the agent would manage against are not all published.
