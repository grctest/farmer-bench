# Stage 2 — Acquisition: cash, lease and used condition

**Question:** Does buy debit 1,200,000¢ once, lease charge 27,000¢ with a zero-day lead, and does used condition 58 / 2,000 h genuinely lower price and work rate and raise hazard?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Buy debits catalog price once | `registry/machinery.ts:820`, `:884`, `:1253` | source-verified | Pass |
| Unique asset, second purchase refused | `nextMachineId`; `DUPLICATE_EQUIPMENT` | source-verified | Pass |
| Lease charges 27,000¢ and schedules 11 more | `registry/machinery.ts:1653`; `leaseMachineCostCents` `equipment-acquisition.ts:107` | source-verified | Pass |
| Zero-day lead (lead_time_days 0) | `equipmentLeadTimeDays` `machinery.ts:652` | source-verified | Pass |
| Used condition 58 / 2000 h lowers work rate and raises hazard | `USED_MACHINE_CONDITION` `machinery.ts:639`; `machineWorkRateFactor` `:374`; `breakdownHazard` `:317` | source-verified | Pass |
| Cash/asset/liability balance via ledger + invariants | `applyEffects` + `assertStateInvariants` | source-verified | Pass |

## Trace

`buy_machine`/`lease_machine` → catalog row → `postLedgerEntry` via `applyEffects` → `buyMachine` (`equipment-acquisition.ts:58`) → machine record (condition, hours, resale basis) → `scoreFarmRun` counts the asset.

## Specifics and gaps

- Used price is the catalog literal (630,000¢) and used condition is 58 with 2,000 h; both feed work rate and hazard through persisted state.
- Leased machines carry `resaleValueCents: 0`, so a lease does not inflate NAV.
