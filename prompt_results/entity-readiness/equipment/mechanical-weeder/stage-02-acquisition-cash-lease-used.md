# Stage 2 — Acquisition: cash, lease and used condition

**Question:** Does buy debit 900,000¢ once and refuse a double purchase, does lease charge 20,250¢ with a zero-day lead, and does used 58 / 2,000 h lower rate and raise hazard?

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
| Lease 20,250¢ + 11 scheduled | `lease_machine` `:1653`; `leaseMachineCostCents` `equipment-acquisition.ts:107` | source-verified | Pass |
| Zero-day lead | `lead_time_days: 0`; `equipmentLeadTimeDays` `machinery.ts:652` | source-verified | Pass |
| Used lowers rate, raises hazard | `USED_MACHINE_CONDITION` `:639`; `machineWorkRateFactor` `:374`; `breakdownHazard` `:317` | source-verified | Pass |
| Ledger + invariants balance | `applyEffects`; `assertStateInvariants` | source-verified | Pass |

## Trace

`buy_machine`/`lease_machine` → catalog → ledger → `buyMachine` → machine record → scoring.

## Specifics and gaps

- Leased weeder has `resaleValueCents: 0`.
