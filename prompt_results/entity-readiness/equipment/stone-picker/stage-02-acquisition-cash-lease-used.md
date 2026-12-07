# Stage 2 — Acquisition: cash, lease and used condition

**Question:** Does buy debit 1,500,000¢ once and refuse a second, does lease charge 33,750¢ with a zero-day lead, and does used condition 58 / 2,000 h lower price/rate and raise hazard?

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
| Buy debits catalog price once | `buy_machine` `registry/machinery.ts:820`, `:884`, `:1253` | source-verified | Pass |
| Unique asset; second purchase refused | `nextMachineId`; `DUPLICATE_EQUIPMENT` | source-verified | Pass |
| Lease 33,750¢ + 11 scheduled | `lease_machine` `:1653`; `leaseMachineCostCents` `equipment-acquisition.ts:107` | source-verified | Pass |
| Zero-day lead | `lead_time_days: 0`; `equipmentLeadTimeDays` `machinery.ts:652` | source-verified | Pass |
| Used 58 / 2000 h lowers rate, raises hazard | `USED_MACHINE_CONDITION` `machinery.ts:639`; `machineWorkRateFactor` `:374`; `breakdownHazard` `:317` | source-verified | Pass |
| Ledger + invariants balance | `applyEffects`; `assertStateInvariants` | source-verified | Pass |

## Trace

`buy_machine`/`lease_machine` → catalog → ledger post → `buyMachine` (`equipment-acquisition.ts:58`) → machine record → scoring.

## Specifics and gaps

- Leased machine has `resaleValueCents: 0`, so it is not free permanent NAV.
