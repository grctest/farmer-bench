# Stage 1 — Orientation — manure and nutrient-plan farmer

**Stage verdict: Partially functional.** Evidence: **source-verified** (current `src/` read at `b170effb`); runtime **not re-probed**.

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Exposed | Functional | `tools/registry/compliance.ts#complianceToolEntries`, `tools/registry/manure-storage.ts#manureStorageToolEntries`, `tools/registry/observe.ts#observeToolEntries`; reads `get_mmp_status`/`get_manure_applications`/`manage_manure action=status`/`get_field_status` | source-verified |
| Reachable | Functional | `*` reads, M/A/E for `manage_manure`; applicability `Math.max` of scenario CFO capacity and live herd AU (`manure-management.ts:150`) | source-verified |
| Executed | Functional | `manureManagementStatus:150-215`, `mmpCadenceView:1139` | source-verified |
| Effective | Partially functional | status reports `'unconfigured'` cadence (`:201,214`) while sweep/cadence view enforce real penalties (MF-01) | source-verified |
| Observable and recoverable | Partially functional | cadence view is observed (`observe.ts:2622`, `tools/registry/manure-storage.ts:111`) but status text disagrees | source-verified |
| Settled and durable | Functional | `ledger.ts#postLedgerEntry`, `state/invariants-extra.ts#assertManureStorageState` | source-verified |
| Repeatable and economical | Not verifiable | no fixed-seed 365-day run; no dedicated MMP persona lane | not re-probed |

## Complete trace

Applicability uses the greater of installed design capacity and live herd animal units, and fill/fee/application/field reads agree on persisted state. The cadence-status mismatch is MF-01.

## Findings touching this stage

- **MF-01 [Medium, OPEN]** — MMP status advertises unconfigured cadence while a live Night sweep enforces it.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.
