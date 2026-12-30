# Stage 9 — Observation and alerts

**Stage verdict: Partially functional.** The current pressure, threshold, stage window and next enabling tool are disclosed through several surfaces; however the scouting record's pressure basis differs from the persisted infection basis (SCL-04), the forecast alert cannot cross its own threshold (SCL-06), and harvest explanation omits the disease (SCL-07).
Evidence: source-verified.

## Surfaces that expose sclerotinia state

| Surface | Content | Source |
|---|---|---|
| `get_field_status` | `crop.id/stage`, `infectionPressure`, `leafWetnessHours`, `predictedFloweringDay`, `rotationPathogenPressure`, derived `sclerotiniaPressurePct` for hosts | `observe-views.ts:5037-5050` |
| `get_spray_stop_status` | `sclerotiniaPressure` from the stand, plus resistance trajectory (advisory) | `observability.ts:2970+`, `3031` |
| `scout_field` | `disease` (noised generic), `epidemiology` (`profileId`, `pressure`, `pressureSource`, `actionThreshold`, `treatment.{treat, economicThreshold, currentPressure}`, `forecast`, `advisoryOnly`), plus the scouting record | `field-work.ts:836-849`, `field-work-advisory.ts:116-260` |
| `scout_field_visit` | paid noisy observation, `treatment` derived from the noisy read, `scoutingHistory` entry | `info-economy.ts:709-860` |
| `get_scouting_history` | combined walks and paid visits | `info-economy.ts:872` |
| threshold alert `pest:threshold:<field>:<profile>` | pressure vs economic threshold, `enablingTool: 'spray_field'`, advisory basis disclosed when using the flat crop-value proxy | `pests.ts:749-840` |
| head-rot alert `crop:head_rot:<field>` | persisted `sclerotiniaDiseasePressure`, `enablingTool: 'spray_field'` | `observe-alerts.ts:1668-1686` |
| crop spray window alert `crop:spray_window:<field>` | flowering-derived deadline and action pressure, `enablingTool: 'spray_field'` | `observe-alerts.ts:1691-1705`, `pests.ts:1420+` |
| forecast alert `pest:forecast:<field>:<profile>` | next-day advisory pressure, `enablingTool: 'scout_field'` | `observe-alerts.ts:2445-2534` |

The alert fan-in is in the observation tail: `pestObservationAlerts` is merged at `observe-views.ts:7640` and `pestForecastAlerts` at `7641`, both reached from `buildObservation` (`observe.ts:5519`). `buildObservation` is the single knob for prompts/tools/scoring.

## Gaps

- **SCL-04 (Medium).** `scout_field` writes `pressure = max(observed.weeds, observed.insects, observed.disease)` into `field.scoutingHistory` (`field-work.ts:944-952`). That value is the generic `pestPressureComponents` with noise, not the persisted infection pressure. But `pestObservationAlerts` (`pests.ts:787-801`) reads the stored `pressure`, and `sprayThresholdBlock` falls back to it. The `epidemiology.treatment` returned by the same scout uses the persisted infection pressure for diseases (`field-work-advisory.ts:162-180`). Consequence: the threshold alert can fire when the treatment decision says no, and vice versa. The persisted truth that settlement will price is not the one the alert reads.
- **SCL-06 (Medium).** `pestForecastAlerts` (`observe-alerts.ts:2494-2503`) and the advisory `forecastPressure` (`field-work-advisory.ts:234-245`) call `pestDegreeDayPressure` with **one day's** GDD. `pestDegreeDayShare` divides by the seasonal 380 GDD threshold, so the thermal term is at most ~15/380 = 0.04 and forecast pressure cannot realistically reach the 0.2 action threshold for this profile. The forecast alert is effectively dead.
- **SCL-07 (Medium).** `harvestExplainView` only includes the disease-pressure limiter/degree-day band for corn/soybean (`observe-views.ts:4528-4562`), so the dry bean sclerotinia loss is neither shown nor explained after the fact.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Observable | current pressure is exposed | `observe-views.ts:5037`, `observe-alerts.ts:1668` | source-verified | pass |
| Observable | threshold + next tool are exposed | `pestObservationAlerts`, `scout_field` | source-verified | pass |
| Observable | stage window + deadline are exposed | `cropSprayWindowAlert`, `observe-alerts.ts:1691` | source-verified | pass |
| Consistent | alert/threshold use the settled pressure basis | `pests.ts:787`, `field-work.ts:944` | source-verified | **fail (SCL-04)** |
| Reachable alert | forecast alert can cross 0.2 | `observe-alerts.ts:2494-2514` | source-verified | **fail (SCL-06)** |
| Explained | harvest explains the loss | `observe-views.ts:4602` | source-verified | **fail (SCL-07)** |
