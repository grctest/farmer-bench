# Stage 5 - Decision

## What works (source-verified)

- Scouting: `scout_field` is a paid, owner-hours action that reveals bounded
  findings with an 80% band and keeps a 12-visit history
  (`src/farmbench/engine/scouting.ts`); `get_scouting_history` merges free
  walks.
- The scout report now publishes the treatment economics:
  `economicThreshold`, `currentPressure`, `preventableLossPct` and
  `netBenefitCentsPerAcre` from `pests.ts#pestTreatmentDecision`, and the
  persisted scouting entry keeps `treat`, `economicThreshold`, `profileId`
  (`field-work-advisory.ts#pestEpidemiologyAdvice`, lines 257-287;
  `field-work.ts`, lines 932-940). The Y-01 claim is verified.
- Treatment: `spray_field` books a fungicide order (label-checked, hygienic,
  weather-window gated); a recent spray cuts infection pressure in the next
  tick and resets pest quality.
- `sprayThresholdBlock` requires a fresh matching scouting read (45 days),
  resistance and consultation gates (`field-work-resistance.ts`, lines
  117-269).
- `pestObservationAlerts` raises a `spray_field` alert from an
  above-threshold scouting read (`pests.ts`, lines 735-800), and
  `pestForecastAlerts` adds a forecast-based alert (`observe-alerts.ts`, lines
  2134-2223).

## Gaps for an agent

- **The forward signal cannot fire and can crash.**
  `pestForecastAlerts` scales a single forecast day's degree-days against
  season-scale thresholds, so no profile can cross `actionThreshold` (N3); on
  day 365 it calls the forecast with an inconsistent horizon and throws a
  `RangeError` (N2).
- **The scout's treatment decision has the same one-day scale** and can record
  `treat: false` before the first positive persisted pressure, after which
  `sprayThresholdBlock` refuses the spray (N3). The same `pressure` value is
  reused across guilds (N3 related).
- **The alert's profit lens is a fixed `100_000` c/ac proxy** because the
  fan-in calls `pestObservationAlerts(state)` without a catalog (N4).
- **The alert ignores scouting age** while the spray gate enforces 45 days
  (N8).
- **`get_disease_risk` bands are hard-coded** at 0.5/0.25 and not tied to the
  profile's action or economic threshold (N9).

## Verdict

**Exposed and functional as a transaction** (scout and spray really mutate
state), but the pre-symptom decision signal is not trustworthy: the agent is
best served by `get_field_status`/`get_disease_risk` after pressure exists,
which is one tick too late.
