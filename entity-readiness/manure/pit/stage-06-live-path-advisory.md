# Stage 06 — Live path versus advisory — manure pit

Gate classification: **Executed Pass** for `advanceManureStorageNight`; **Partial** for adjacent helpers (F-05, F-11).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: Night path is live | `engine/finance-system.ts:53` import, `:147` call |
| source-verified: call chain | `tick.ts#runTick:99-105` → finance system → `advanceManureStorageNight` |
| source-verified: `manureReconciliation` has zero callers | grep of `src/farmbench/**/*.ts`: definition only at `manure-storage.ts:297-316` |
| source-verified: `manureStorageSafe` only re-exported | `public/engine.ts:622`, `public/engine-operations.ts:243`; no engine/tool call site |
| source-verified: `mmpCadenceView` only called by `mmpOverduePenaltyCents`, which has no callers | `manure-storage.ts:773-854` |
| source-verified: real MMP enforcement uses a different function | `compliance.ts#sweepMmpDeadlines:562`, called at `finance/lending-night.ts:124` |

## Full implementation trace

Public tool/action: none for the Night mutation; `manage_manure action:status` is the read side.

Schema/registration: n/a (Night system, not a tool).

Availability: gated by presence of `manureStorage.facilities`; absent seam is a no-op.

Handler → engine mutation: `advanceManureStorageNight` mutates facility levels, posts overflow fines, cures windrows and stamps `manureStorageLastHerdKg`. All fields persist in `extendedSystems`.

Scheduler/Night: confirmed live at `finance-system.ts:147` after lending/covenant sweeps; invariants run once at the end of `runTick`.

Observation/alert: status + `manureAlerts`; no `mmpCadenceView` data reaches observation.

Ledger/NAV/settlement: overflow fine posts through `postLedgerEntry`; cadence penalty helper does not post anything and has no caller.

Invariants: `assertManureStorageState` runs at every tick; no invariant ties `manureStorageLastHerdKg` to `herdManureKg`.

Evidence class: source-verified; no runtime probe.

## Conclusion

The advertised live path is real: `advanceManureStorageNight` runs nightly and moves the pit balance. Honest identification of dead helpers: `manureReconciliation`, `manureStorageSafe`, `mmpCadenceView` and `mmpOverduePenaltyCents` are documented/exported but not part of any production loop — a helper that is merely re-exported is not an implemented loop, as the prompt requires.
