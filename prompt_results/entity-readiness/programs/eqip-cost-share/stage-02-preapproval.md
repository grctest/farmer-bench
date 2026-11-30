# Stage 2 — Preapproval (`eqip`)

**Bottom line: PARTIAL (EQ-03, EQ-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_grant` accepts `approved` and `practiceStarted` keys (`programs.ts:501-502`). |
| Reachable | PARTIAL | No separate preapproval tool or persisted marker exists (EQ-04); the flags are supplied on the claiming call. |
| Executed | PARTIAL | `evaluateExtendedProgram` returns `PRACTICE_BEFORE_APPROVAL` when `practiceStarted && !approved` (`engine/programs.ts:413-419`); a caller can simply set `approved: true`. |
| Effective | FAIL | No state-backed authorization record; the gate is self-certified (EQ-03/EQ-04). |
| Observable | PARTIAL | Rejection code specific and non-destructive, but no `enablingTool` names a preapproval tool because none exists. |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Fix and regressions** for EQ-03/EQ-04 in `findings-and-fixes.md`. Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **preapproval**, the current source is partially functional: `engine/programs.ts#evaluateExtendedProgram/#apply_grant/#programStackingConflict`, `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `engine/tax.ts#recordedTaxElectionAssetClass`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The open item on this stage is EQ-01 (Published rate and lag diverge from the calibrated band) EQ-02 (Practice cost is caller-declared) EQ-03/EQ-04 (Preapproval/conservation are caller booleans with no persisted record). No runtime provider or full test suite was run.
