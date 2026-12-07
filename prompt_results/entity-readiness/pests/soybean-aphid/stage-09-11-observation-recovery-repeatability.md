# Stages 9–11: observation/alerts, failure recovery, profit/invariants/repeatability

Entity `soybean_aphid`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Scouting entry | persisted `pressure`=max(components), `treatment {treat, economicThreshold, currentPressure, profileId}` | `field-work.ts:900-961` | source-verified |
| Scout output | pressures, pestQuality, expectedLossPct, epidemiology, advice, resistance | `field-work.ts:943-1005` | source-verified |
| Threshold alert | `pestObservationAlerts` emits `spray_field` alert | `pests.ts:634-699`, `observe-views.ts:3428` | source-verified |
| Forecast alert | `pestDegreeDayPressure` forecast | `observe-alerts.ts:1900-1945` | source-verified |
| Spray rejections | ENABLING_TOOL_REQUIRED/SCOUT_REQUIRED, BELOW_ACTION_THRESHOLD, RESISTANCE_LIMIT, DUPLICATE_SPRAY, LABEL_RATE_EXCEEDED, PRECONDITION_FAILED | `field-work-resistance.ts:120-265`, `field-work.ts:380-460` | source-verified |
| Invariants | resistance bounds asserted | `state/invariants.ts:637` | source-verified |
| Scoring | `scoreFarmRun` includes assets/liabilities | `scoring.ts` | source-verified (path) |

## Trace and judgement
- **Stage 9: functional with friction.** Scout readouts name the next tool; the
  threshold alert names `spray_field`. Friction: the alert collapses guilds to
  one scalar (`pests.ts:667-677`), so on soybean the first matching profile in
  registry order (`soybean_aphid` at `:363` before `white_mould` at `:392`) is
  alerted regardless of which guild dominated (finding SA-L2).
- **Stage 10: largely recoverable.** Out-of-stage, low cash, blocked PHI/REI,
  washed spray, duplicate, and resistance limit return specific codes without
  minting a lot or cash; caller-forged efficacy is not accepted.
- **Stage 11: technically durable, economically unproven.** Aphid pressure,
  resistance streaks and scouting history persist across ticks and seasons;
  invariants hold structurally. Economic reconciliation is not runtime-probed
  and the harvest pressure mismatch (SA-M1) blocks a trustworthy profit figure.
