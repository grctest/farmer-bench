# Stages 9–11: observation/alerts, failure recovery, profit/invariants/repeatability

Entity `gray_leaf_spot`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Scouting entry | persisted `pressure`=max(components), `treatment {treat, economicThreshold, currentPressure, profileId}` | `field-work.ts:900-961` | source-verified |
| Scout output | pressures, pestQuality, expectedLossPct, epidemiology, advice | `field-work.ts:943-1005` | source-verified |
| Threshold alert | `pestObservationAlerts` emits `spray_field` alert | `pests.ts:634-699`, `observe-views.ts:3428` | source-verified |
| Forecast alert | `pestDegreeDayPressure` forecast | `observe-alerts.ts:1900-1945` | source-verified |
| Wetness pressure alert | `stand.infectionPressure >= 0.5` → `get_spray_stop_status` advice | `observe-alerts.ts:1246-1252` | source-verified |
| Spray rejections | ENABLING_TOOL_REQUIRED/SCOUT_REQUIRED, BELOW_ACTION_THRESHOLD, RESISTANCE_LIMIT, DUPLICATE_SPRAY, LABEL_RATE_EXCEEDED, PRECONDITION_FAILED | `field-work-resistance.ts:120-265`, `field-work.ts:380-460` | source-verified |
| Invariants | resistance bounds asserted | `state/invariants.ts:637` | source-verified |
| Scoring | `scoreFarmRun` includes assets/liabilities | `scoring.ts` | source-verified (path) |

## Trace and judgement
- **Stage 9: functional with friction.** Scout readouts and the wetness alert
  disclose pressure and the next tool. Friction: the threshold alert collapses
  guilds to one scalar (`pests.ts:667-677`); on corn `corn_rootworm` (`:349`)
  precedes `gray_leaf_spot` (`:377`) in registry order, so the alert may name
  rootworm even when disease dominates (finding GLS-L2).
- **Stage 10: largely recoverable.** Out-of-stage, low cash, blocked PHI/REI,
  washed spray, duplicate, and resistance limit return specific codes without
  minting a lot or cash; caller-forged efficacy is not accepted.
- **Stage 11: technically durable, economically unproven.** Infection pressure
  persists on the stand and survives ticks and the year boundary via the
  year-indexed history; invariants hold structurally. Economic reconciliation
  (3,000¢/ac vs yield/grade saved) is not runtime-probed.
