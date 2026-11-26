# Stage 06 — Live path versus advisory — manure stockpile

Gate classification: **Executed Pass; helpers Partial (F-11)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: live Night fill | `finance-system.ts:53,147` |
| source-verified: zero-call reconciliation | `manure-storage.ts#manureReconciliation:297-316` |
| source-verified: re-export-only safety helper | `public/engine.ts:622`, `public/engine-operations.ts:243` |
| source-verified: uncalled cadence helpers | `manure-storage.ts:773-854` |
| source-verified: real enforcement owner | `compliance.ts#sweepMmpDeadlines:562` |

## Full implementation trace

Public tool/action: none for Night; `manage_manure action:status` read.

Schema/registration: n/a for Night.

Availability: facility required.

Handler → engine mutation: fill/fine/cure/snapshot persisted.

Scheduler/Night: confirmed live after lending sweeps.

Observation/alert: status + alerts only; no cadence view.

Ledger/NAV/settlement: overflow fine posts; cadence helper posts nothing.

Invariants: `assertManureStorageState` each tick.

Evidence class: source-verified; no runtime probe.

## Conclusion

The live path is real; the documented-but-uncalled helpers are identified and not credited as implemented loops.
