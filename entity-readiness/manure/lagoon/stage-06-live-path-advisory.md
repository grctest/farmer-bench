# Stage 06 — Live path versus advisory — manure lagoon

Gate classification: **Executed Pass; Adjacent helpers Partial (F-11)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: live Night mutation | `finance-system.ts:53,147` |
| source-verified: zero callers for reconciliation | `manure-storage.ts#manureReconciliation:297-316` (definition only) |
| source-verified: safety helper only re-exported | `public/engine.ts:622`, `public/engine-operations.ts:243` |
| source-verified: cadence helpers uncalled | `manure-storage.ts:773-854` (mutually recursive only) |
| source-verified: real MMP sweep owner | `compliance.ts#sweepMmpDeadlines:562` at `finance/lending-night.ts:124` |

## Full implementation trace

Public tool/action: none for Night fill; `manage_manure action:status` read.

Schema/registration: n/a for Night.

Availability: gated on facility presence.

Handler → engine mutation: `advanceManureStorageNight` fills, fines, cures and stamps snapshot; all persisted in `extendedSystems.manureStorage`.

Scheduler/Night: confirmed live after lending/covenant sweeps; `runTick` validates invariants afterwards.

Observation/alert: status and alerts only; no cadence view surfaced.

Ledger/NAV/settlement: overflow fine posts; cadence helper posts nothing.

Invariants: `assertManureStorageState` each tick.

Evidence class: source-verified; no runtime probe.

## Conclusion

The required live path is present and the genuinely uncalled helpers are identified honestly; re-export alone is not credited as an implemented loop.
