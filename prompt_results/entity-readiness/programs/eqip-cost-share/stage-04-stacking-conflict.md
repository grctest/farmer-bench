# Stage 4 — Stacking conflict (`eqip`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `programStackingConflict` (`engine/programs.ts:74-101`) declares `eqip:crp` and `crp:eqip` (`:91-92`); `programStackingAllowed` (`:104-111`) wraps it. |
| Reachable | PASS | `apply_grant` checks stacking before the cost-share branch (`tools/registry/programs.ts:468-479`) and `evaluateExtendedProgram` re-checks `definition.conflictsWith` plus `programStackingConflict` (`engine/programs.ts:403-412`). |
| Executed | PASS | A stored CRP key `crp:<parcelId>` normalizes to `crp` (`engine/programs.ts:50-59`), so `programStackingConflict('eqip','crp:<parcel>')` is true. `enroll_crp` likewise checks `programStackingConflict(entry, 'crp:<parcel>')` (`leases.ts:1694-1706`). |
| Effective | PASS | The conflicting application returns `PROGRAM_CONFLICT` with no ledger or `programsState` mutation (`programs.ts:474-479`; `leases.ts:1701-1706`). |
| Observable | PASS | Conflict data includes `conflictsWith` list. |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** `definition.conflictsWith.includes(activeId)` uses the raw stored key and would not match `crp:<parcel>`, but the OR'd `programStackingConflict(definition.id, activeId)` covers it (`engine/programs.ts:403-409`), so the gate is effective. Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **stacking conflict**, the current source is partially functional: `engine/programs.ts#evaluateExtendedProgram/#apply_grant/#programStackingConflict`, `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `engine/tax.ts#recordedTaxElectionAssetClass`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The open item on this stage is EQ-01 (Published rate and lag diverge from the calibrated band) EQ-02 (Practice cost is caller-declared) EQ-03/EQ-04 (Preapproval/conservation are caller booleans with no persisted record). No runtime provider or full test suite was run.
