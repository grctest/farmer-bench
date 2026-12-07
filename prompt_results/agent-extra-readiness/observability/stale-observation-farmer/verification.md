# Verification - stale-observation farmer

## What was verified

- `infoNotExpired` is inclusive (`<=`) on a fixed 365-day basis, with many live callers (`engine/info-state.ts:324-332`).
- `offsetInfoDays` has a live caller (`tools/registry/info-advice.ts:611`).
- `imageryAlerts` fires at `days <= 2` and after expiry, and names `order_imagery` (`engine/imagery.ts:364-379`).
- `sensorNoiseMultiplier` reaches installed sensors in scouting, advice and imagery confidence (`info-sensors.ts:185-202`; `imagery.ts:171-194`).
- Imagery tools are registered and have live handlers (`tools/registry.ts:157`; `registry/imagery.ts:22-103`).
- The order cap is a hard reject with no pruning path (`imagery.ts:52,153-156,238`).

## What was not verified

- No dispatcher probe, no `--seed 1` run, no model provider, no test/check chain (runtime "not re-probed"). The brief forbids them.
- The economic outcome of freshness-aware imagery over 365 days.
- The persisted-snapshot population that might actually lack `validUntilYearIndex` (F-09-02 is a latent risk, proven from the type, not from a live record).

## Queries used

- `grep infoNotExpired|offsetInfoDays|imageryAlerts|sensorNoiseMultiplier|weatherSensorMultiplier|scoutingSensorMultiplier|marketSensorMultiplier` over `src/farmbench`
- `grep imagery` over `src/farmbench`
- reads of `engine/imagery.ts`, `engine/info-state.ts`, `engine/info-sensors.ts`, `tools/registry/imagery.ts`, `engine/observe-views.ts:3380-3406`, `tools/registry/info-economy.ts:625-664`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and all stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 365-day probe outcome |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
