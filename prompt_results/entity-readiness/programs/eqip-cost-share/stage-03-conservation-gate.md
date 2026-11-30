# Stage 3 — Conservation gate (`eqip`)

**Bottom line: PARTIAL (EQ-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_grant` accepts `conservationCompliant` (`programs.ts:503`); `definition.conservationRequired = true` (`:128`). |
| Reachable | PASS | `evaluateExtendedProgram` rejects with `CONSERVATION_NONCOMPLIANCE` when the flag is false (`engine/programs.ts:420-422`). |
| Executed | PARTIAL | The value is `input['conservationCompliant'] !== false` (`programs.ts:503`), so omission is treated as compliant and there is no state derivation from `state.extendedSystems?.compliance`. |
| Effective | FAIL for authority | A caller can assert compliance; no persisted conservation evidence is read by this handler. |
| Observable | PASS | Specific, non-destructive code emitted (`:507-513`). |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** Other program paths do use state-derived conservation compliance: ARC/PLC calls `fsaEligibility` with `conservationCompliant: !violations.some(kind === 'crp_planting')` (`programs.ts:671-674`). EQIP does not reuse that authority — EQ-03.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **conservation gate**, the current source is fully functional at the source-wiring level: `engine/programs.ts#evaluateExtendedProgram/#apply_grant/#programStackingConflict`, `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `engine/tax.ts#recordedTaxElectionAssetClass`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The entity-level caveat (EQ-01 (Published rate and lag diverge from the calibrated band) EQ-02 (Practice cost is caller-declared) EQ-03/EQ-04 (Preapproval/conservation are caller booleans with no persisted record)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
