# Stages 9–11: observation/alerts, failure recovery, profit/invariants/repeatability

Entity `corn_rootworm`. Seed 42, current ruleset, "standard diversified farm",
365 days. Source-only; runtime behaviour not re-probed.

## Evidence matrix

| Aspect | Detail | Symbol | Evidence |
|---|---|---|---|
| Scouting entry | `scout_field` persists `scoutingHistory` with `pressure` = max(components), `treatment {treat, economicThreshold, currentPressure, profileId}` | `field-work.ts:900-961` | source-verified |
| Scout output | weeds/insects/disease, pestQuality, expectedLossPct, epidemiology, advice, resistance | `field-work.ts:943-1005` | source-verified |
| Threshold alert | `pestObservationAlerts` reads persisted history and emits `spray_field` alert when `pestTreatmentDecision.treat` | `pests.ts:634-699`, `observe-views.ts:3428` | source-verified |
| Forecast alert | `pestDegreeDayPressure` + `scout_field` enabling tool | `observe-alerts.ts:1900-1945` | source-verified |
| Spray rejections | `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`, `BELOW_ACTION_THRESHOLD`, `RESISTANCE_LIMIT`, `DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED`, `PRECONDITION_FAILED` (drift) | `field-work-resistance.ts:120-265`, `field-work.ts:380-460` | source-verified |
| Duplicate guard | `duplicateSprayForField` blocks a repeat completed pass of the same product | `field-work.ts:437-451` | source-verified |
| Invariants | `assertStateInvariants` checks resistance and pest state | `state/invariants.ts:637` | source-verified |
| Scoring | `scoreFarmRun` includes ending assets/liabilities | `scoring.ts` | source-verified (path) |
| Year boundary | `yearIndex` on scouting history and resistance streaks | `field-work.ts:901-902`, `agronomy.ts:617-723` | source-verified |

## Trace and judgement

- **Stage 9 (observation/recovery): functional with friction.** `scout_field`
  discloses guild pressures, an advisory treatment decision, resistance and the
  advice string naming the next tool. The threshold alert names `spray_field`.
  Friction: `pestObservationAlerts` feeds a single scalar scouting pressure into
  all three guilds (`pests.ts:667-677`), so on corn the profile it alerts is the
  first matching profile in registry order (`corn_rootworm` at `:349` before
  `gray_leaf_spot` at `:377`) rather than a guild-specific read (finding CR-L2).
- **Stage 10 (failure modes): largely recoverable.** Out-of-stage pest is
  zeroed by the stage gate; insufficient cash, blocked PHI/REI, weather-washed
  spray, duplicate treatment and resistance limit each return a specific code
  and do not mint a lot or cash. Caller-forged efficacy is not accepted - the
  gate reads the profile. Untreated outbreak reduces quality (recoverable by
  spraying or beneficial release). No destructive rejection was found.
- **Stage 11 (profit/invariants/repeatability): technically durable, economically
  unproven.** Pressure and resistance state are persisted on stand quality,
  scouting history and work orders, and survive a tick; invariants assert
  resistance bounds. A second season reuses the same persisted profiles and
  resistance streaks. Economic reconciliation (cost 2,600¢/ac vs yield/grade
  saved) is not runtime-probed, and the harvest settlement pressure mismatch
  (CR-M1) means the booked pest economics cannot be trusted as entity profit.
