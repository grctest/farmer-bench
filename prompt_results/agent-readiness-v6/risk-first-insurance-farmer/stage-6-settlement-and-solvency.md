# Stage 6 — Settlement and solvency

Stage verdict: Partially functional — premiums, indemnities, receivables, payables, liquidation priority, and bankruptcy guards post once, but indemnity eligibility inherits the caller-attested document gap from stage 5.

## Scope

Premiums, indemnities, appeal payments, grant receivables, rent/payroll/tax, `get_fsa_payment`, liquidation priority, debt discharge, and bankruptcy gates.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_fsa_payment`) | source-verified |
| Provider schema / fallback / aliases | n/a for Night; tool aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` applies `bankruptcyReason` to `isTerminatedCallBlocked` names | source-verified |
| Handler | claim/appeal handlers post cash immediately on overturn; grant handlers create receivables | source-verified |
| Engine mutation | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`, `#insuranceSettlementNight`; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`; `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight`; `src/farmbench/engine/fsa.ts#liquidationPriority`, `#debtDischarge`, `#insolvencyRecovery` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` fixed order | source-verified |
| Persisted state / invariants | `src/farmbench/engine/ledger.ts#assertLedgerBalanced`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `get_upcoming_obligations`, `Observation.cashFlow`, bankruptcy notices | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#bankruptcyReason`, `#terminalSettlementPayout` | source-verified |

## Positive path

`insuranceSettlementNight` settles ready claims once with coverage-void filing checks; `grantReceiptsNight` books approved cost-share cash; `terminalSettlementPayout` applies `insolvencyRecovery` on the forced-liquidation basis only.

## Negative / guard path

Coverage void for missed acreage/sales-closing filings denies indemnity; blocked claims post zero; bankruptcy blocks further tool mutation; `liquidationPriority`/`debtDischarge` bound recovery. Indemnity readiness still depends on the caller-supplied `claimDocumentsComplete` flag (F16-01).

## Source citations

- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`, `#insuranceSettlementNight`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`
- `src/farmbench/engine/fsa.ts#liquidationPriority`, `#debtDischarge`, `#insolvencyRecovery`
- `src/farmbench/engine/scoring.ts#bankruptcyReason`, `#terminalSettlementPayout`

## Findings

No new source defect at this stage; stage 5's F16-01 propagates here.
