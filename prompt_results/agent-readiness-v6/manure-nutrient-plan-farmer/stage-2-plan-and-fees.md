# Stage 2 — Plan and fees — manure and nutrient-plan farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Exposed | Functional | `tools/registry/compliance.ts#file_report` aliases `mmp`/`mmp_initial`/`mmp_annual_update`, `record_construction_review`; status reads | source-verified |
| Reachable | Functional | M/A/E, `manure-management.ts:150` applicability | source-verified |
| Executed | Partially functional | `manureManagementAnnualFeeCents`, `MMP_INITIAL_FILING_FEE_CENTS`, `MMP_ANNUAL_FEE_MIN_CENTS/CAP_CENTS`, `mmpConstructionPermitFeeCents`; `tools/registry/compliance.ts:241` repeats `'unconfigured'` | source-verified |
| Effective | Partially functional | cadence helpers (`manure-management.ts:298-357`) have no production caller (MF-02); threshold boundary diverges (MF-05) | source-verified |
| Observable and recoverable | Partially functional | `get_mmp_status`/`file_report` recovery exists; status label disagrees with sweep | source-verified |
| Settled and durable | Functional | filing fees via `ledger.ts#postLedgerEntry` | source-verified |

## Complete trace

Initial/annual fee caps, anniversary timing, construction review, retention and the explicit simulation-only/no-external-submission status are source-supported. `get_nmp_status` remains a synthetic N-plan readout distinct from the mandatory MMP path. Open: MF-02 (uncalled cadence helpers), MF-05 (threshold boundary).

## Findings touching this stage

- **MF-02 [Low, OPEN]** — cadence helper set has no production caller.
- **MF-05 [Low, OPEN]** — MMP threshold `>` vs construction review `>=`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.
