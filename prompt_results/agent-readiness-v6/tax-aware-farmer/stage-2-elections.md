# Stage 2 — Elections (tax-aware)

**Stage verdict:** Partially functional.

**Scope:** `get_tax_forms` what-if inputs vs `taxElectionState` and `CALIBRATED_TAX`; `file_tax_return` with `expensingLimitCents`, `assetCostCents` and deduction aliases; whether a public mutation lets the agent choose an asset class or expense-vs-depreciate treatment.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/finance-tax.ts` (`file_tax_return`), `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`expensingLimitCents`, `assetCostCents`, `deductions`) | source-verified | What-if keys advertised; handler reports `ignoredArgs`. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handler. |
| Handler | `src/farmbench/tools/registry/finance-tax.ts` (131–188) | source-verified | `validateTaxElection` clamps caller values. |
| Engine mutation | `src/farmbench/engine/tax.ts#taxElectionState` (83), `#validateTaxElection` (131), `#recordedPurchaseBasisCents` (45), `#taxBasisKey` (37) | source-verified | Election derived from recorded basis. |
| Scheduler / Night caller | `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` | source-verified | Night audit uses filed position. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Filing markers bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (tax slice via `get_tax_forms`) | source-verified | Read-only what-if. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Filing posts tax ledger. |

## Positive path

`validateTaxElection` clamps expensing to the §179 cap, reports `BASIS_NOT_RECORDED`/`ignoredArgs`, and `stateDerivedTaxPosition` builds the return from ledger-measured income; caller `assetCostCents`/`expensingLimitCents` cannot inflate a deduction (finance-tax.ts:161–184).

## Negative / guard path

`taxElectionState` derives its election solely from `recordedPurchaseBasisCents`, but `taxBasisKey` has no production caller and is listed in `scripts/unused-exports-baseline.json:184`, so recorded basis is zero in a real run. No public mutation lets the agent choose an asset class or expense-vs-depreciate treatment; the election controls are what-if only. This is TAX-01, not an invented tool.

## Findings

- TAX-01 (High): no production basis producer; elections have a zero basis input — [findings-and-fixes.md](findings-and-fixes.md).
