# Verification

## Method
Source-first review of `src/farmbench/engine/state/*`, `care.ts`, `drying.ts`, `livestock-tick-helpers.ts`,
`livestock-reserves.ts`, `livestock-sale-gate.ts`, `food-safety.ts`, `ledger.ts`, `scoring.ts`,
`invariants.ts`, `observe-alerts.ts`, `scheduler/carry-over.ts`. Non-test `lat.md/` was consulted for
design intent; `plans/` and old prompt text were not used for current status.

## Source-derived checks
| # | Check | Result |
|---|---|---|
| 1 | Every contract surface field has a declared type | Pass — `HerdState`, `FieldState`, `InventoryLotState`, `HealthEpisodeState`, `NoticeState` |
| 2 | Severity bounded | Pass — `healthPct` 0..100 invariant; `compaction` 0..1; mycotoxin 0..100 |
| 3 | Integer settlement | Pass — `settleMortality` integer head loss; `postLedgerEntry` `assertSafeInteger` |
| 4 | Absolute ordinals for persistence | Pass — care stamps, `heatDamageApplied`, `serviceCreditPostedYearIndex`, `startedYearIndex` |
| 5 | Exactly-once | **Gap** — bounded `recentTasks` ring (F2) |
| 6 | Single refusal authority | Pass — `LIVESTOCK_SALE_GATE_CODES`, `SharedConsumptionOutlet` |
| 7 | Balanced ledger | Pass — `postLedgerEntry` rejects unbalanced |
| 8 | Invariant hub on read/tick | Pass — `assertStateInvariants` (+ `assertSummaryInvariants`) |
| 9 | Snapshot re-verification | Pass — `writeSnapshotImpl`/`parseSnapshotRow` documented in `provenance-integrity` |
| 10 | Caller attestation discarded | Pass at the gate layer — `callerAttestationIgnoredArgs` / `CALLER_ATTESTATION_ARG_KEYS` referenced by contract; see prompt 02/03 for outlet detail |

## Replay / year-boundary assertions
- Care stamps and lot heat-damage stamps are absolute ordinals, so a day-365 rollover does not reset them.
- `scoreFarmRun` selects holding vs forced basis from resolved outcome, never from a caller label.
- `postLedgerEntry` is idempotent under `onceKey` and rejects post-close writes.

## Explicit non-re-probed statements
- **Runtime not re-probed.** No seed-1/2/3 run, no 730-day run, no `realism_v1` run, and no public-dispatcher probe was executed (none authorized).
- No tests, lint, typecheck, `lat check`, full checks or live providers were run.
- Gate 10 is therefore **Not verifiable**, not passed.
