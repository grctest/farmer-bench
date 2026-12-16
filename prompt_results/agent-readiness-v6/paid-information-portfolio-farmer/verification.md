# Verification - paid-information-portfolio farmer

## Recorded inputs

Seed `110`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks, individual livestock detail. No dispatcher run, no model provider, no `bun test`/check chain was executed: the runtime column is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `sensorNoiseMultiplier` | `src/farmbench/engine/info-sensors.ts:203` |
| `publishedSensorNoiseMultiplier` | `src/farmbench/engine/info-sensors.ts:101` |
| `duplicateActiveSensor` | `src/farmbench/engine/info-sensors.ts:189` |
| `sensorResidualCents` | `src/farmbench/engine/info-sensors.ts:272` |
| `subscriptionNoiseMultiplier` | `src/farmbench/engine/info-subscriptions.ts:162` |
| `pruneExpiredSubscriptions` | `src/farmbench/engine/info-subscriptions.ts:142` |
| `adviceQualityMultiplier` | `src/farmbench/engine/info-network.ts:490` |
| `infoEconomyToolEntries` | `src/farmbench/tools/registry/info-economy.ts:271` |
| `createStripTrialRecord` / `stripTrialEstimate` / `stripTrialVarietyDecision` / `settleStripTrialsNight` | `src/farmbench/engine/strip-trials.ts:88/173/249/329` |
| `createForecastSubmission` / `forecastCalibrationReport` | `src/farmbench/engine/marketing-plan.ts:332/466` |
| `settleStripTrialsNight` caller | `src/farmbench/engine/finance-system.ts:189` |

## What the source establishes

- Purchases are guarded, catalog-priced and capped by cash and owner hours; NAV prices an installed sensor at or below cost.
- Fidelity multipliers have live consumers in observation and advice, but no settlement consumer.
- Trial and forecast inference are computed and persisted, with no engine consumer of their recommendations.

## What the source cannot establish

- Whether the information portfolio is profitable over 365 days (needs a fixed-seed dispatcher run with an authorized probe).
- Exact ledger account names for each purchase (not re-derived in this pass).
- Any claim that a given seed reaches a terminal state without harness faults.
