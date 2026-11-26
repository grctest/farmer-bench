# Stage 02 — Daily generation and storage dynamics — compost windrow

Gate classification: **Executed Pass; Effective Partial (F-18, F-08)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: generation feeds host facility, not windrow | `manure-storage.ts#advanceManureStorageNight:367-410` |
| source-verified: windrow temperature from seeded roll | `manure-storage.ts:411-430` (`bernoulli`, `uniform`, stream `manure.compost`) |
| source-verified: cure requires 3 turns and 60 days | `manure-storage.ts:435-436` with `#COMPOST_TURNS_REQUIRED:50`, `#COMPOST_CURE_DAYS:51` |
| source-verified: turn spacing ≥7 days | `manure-storage.ts#turnCompost:640-644` |
| source-verified: Night caller | `finance-system.ts:147` |
| source-verified: host facility level clamped after overflow | `manure-storage.ts:409` |

## Full implementation trace

Public tool/action: `manage_manure action:turn` turns a windrow; no tool mutation for temperature/cure.

Schema/registration: `windrowId`/`windrow_id` admitted by closed schema.

Availability: windrow must exist and not be cured; ≥7 days since last turn (`PREREQUISITE` registered code).

Handler → engine mutation: `turnCompost` increments `turnCount`, stamps `lastTurnDay`/`lastTurnYearIndex`, cost 0. Night computes seeded temperature 52–64 °C on the hot roll, 38–48 °C otherwise, computes age in absolute days, sets `cured` when `turnCount ≥ 3 && age ≥ 60`.

Scheduler/Night: `tick.ts#runTick:99-105` → `finance-system.ts:147`.

Observation/alert: status temperature/turn/cured; cured alert.

Ledger/NAV/settlement: no postings; no NAV value for windrows or feedstock beyond the host facility drawdown.

Invariants: temperature 0–100 °C, positive feedstock, facility reference checked each tick.

Evidence class: source-verified; no runtime probe.

## Conclusion

Cure is live and reachable inside 365 days (turns at ~day 0/7/14, cure at day 60). Feedstock mass leaves the host facility at build, and the Night pass tracks temperature/cure but not mass shrink of the windrow itself.
