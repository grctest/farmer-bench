# Stage 1 - Orientation

## What works (source-verified)

- `get_climate` publishes the active regime and catalog definition
  (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`;
  `src/farmbench/engine/weather.ts#climateRegimeForYear`).
- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts#eventsToolEntries`)
  reads `CALIBRATED_EXTREMES`; with `includeDeclaredTrigger` it returns the
  declared trigger, `triggerBasis`, `aspirational` and the matching live band.
- `eventsToolEntries` also lists active events and their effects;
  `heatDomeTriggerBand()` publishes `{minC, triggerTempC, maxC, requiredHotDays}`
  (events.ts lines 546-556).
- `get_field_status` shows stage, GDD and heat-related stand telemetry.

## Gaps for an agent

- The trigger band is readable, but the probability of today's armed dome and
  the expected hot-day streak are not exposed; the agent cannot distinguish
  "armed and building" from "not armed" (Low).
- The declared trigger (35 C x 5 July days) and the live one (32 C x 5 days,
  July-only only when enforced) differ, and the readout marks the declared one
  aspirational only when asked (documented, Low).

## Verdict

**Exposed and functional**.
