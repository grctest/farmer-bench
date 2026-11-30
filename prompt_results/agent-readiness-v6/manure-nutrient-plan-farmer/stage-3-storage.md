# Stage 3 — Storage — manure and nutrient-plan farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Exposed | Functional | `tools/registry/manure-storage.ts#manureStorageToolEntries` (`register`/`status`/`haul`/`pile`/`turn`/`apply`) | source-verified |
| Reachable | Functional | M/A/E, pits/lagoons/stockpiles | source-verified |
| Executed | Functional | `registerManureFacility`, `engine/manure-storage.ts#advanceManureStorageNight:501-619` | source-verified |
| Effective | Functional | `dailyManureKg`/`herdManureKg`, application drawdown, overflow fine **once per episode** (`:514,523-531`), mark cleared on drawdown (`:550-555`) | source-verified |
| Observable and recoverable | Functional | `manureAlerts:1086`, persisted `manureOverflowMarks:619` | source-verified |
| Settled and durable | Functional | fines via `ledger.ts#postLedgerEntry`, `state/invariants-extra.ts#assertManureStorageState` | source-verified |
| Repeatable and economical | Not verifiable | no fixed-seed 365-day run | not re-probed |

## Complete trace

Storage fill, drawdown, overflow and compost curing are driven by the finance Night caller and consume direct `apply_manure` records. The prior MF-04 nightly re-fine gap is **RESOLVED**: fines are now episode-scoped and the mark persists.

## Findings touching this stage

- **MF-04 — RESOLVED** (episode marker at `manure-storage.ts:514,523-531,550-555,619`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.
