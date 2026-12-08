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

## Enhancement pass
- **Re-verified (source-verified)**: `livestock-sale-gate.ts#persistedZoneDistanceMiles` `:385-398` and zone blocks `:541-580`; `care.ts#MAX_CARE_TASK_RECORDS` `:169`, claim guards `:480-511`, slice `:579`; `care.ts#careStatus` `:402-453`; `care.ts#daysSince` `:712-719`.
- **Re-verified (committed-artifact)**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are all absent; `tool-catalog.md`, `tool-plumbing.md`, `tools.md` exist.
- **New**: caller distance at `livestock-sale-gate.ts:284,538-540` overrides persisted zone distance; no live caller passes it (grep).
- **Could not be re-verified**: runtime behaviour (no probe authorized).
- **Queries used**: grep `persistedZoneDistanceMiles|MAX_CARE_TASK_RECORDS|careTaskClaimedThisTick|careTaskClaimedThisDay|function daysSince|careStatus` over `src/farmbench/engine`; grep `distanceToInfectedPremisesMiles` over `src/farmbench`; reads of `care.ts:300-729`, `livestock-sale-gate.ts:225-599`, `ledger.ts:140-249`, `livestock-reserves.ts:190-284`, `drying.ts:910-959`, `observe-alerts.ts:485-529`; directory listing and per-file glob of `lat.md/`.
- **Evidence-class summary**: source-verified for every re-checked claim; committed-artifact for the documentation-absence check; no runtime-probed claims. The original verdict stands.
