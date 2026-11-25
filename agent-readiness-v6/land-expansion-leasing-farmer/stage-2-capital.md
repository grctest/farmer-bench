# Stage 2 — Capital

Stage verdict: Fully supported by source — state-derived underwriting, caps, Night disbursement, interest/debt sync, collateral/lien gates, and caller-rating/price rejection are wired.

## Scope

`request_credit`, `borrow_operating_line`, `request_emergency_micro`, `pledge_collateral`, `release_lien`, `file_lender_package`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` | source-verified |
| Provider schema / fallback / aliases | closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas`; fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | credit handlers call engine decision/issue functions and ignore caller rating/price | source-verified |
| Engine mutation | `src/farmbench/engine/credit.ts#creditDecision`, `#creditRateBps`, `#borrowingBaseCents`; `src/farmbench/engine/finance.ts#issueTermLoan`, `#borrowOperatingLine`, `#syncDebt`; `src/farmbench/engine/lender.ts#recordCollateralPledge`, `#recordLienRelease`, `#lienSaleGuard` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `#settlementSweepsNight`, `#covenantsNight` via `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | `finance.debtCents`, `termLoans`, `programsState` lien keys; `assertStateInvariants` | source-verified |
| Observation | `get_credit_status`, `get_lender_status`, covenant/remedy notices | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeDetailedNav` includes debt/covenant buckets | source-verified |

## Positive path

`creditDecision` derives rating from state signals; approved term loans and operating lines post debt/cash and schedule disbursement; `pledge_collateral` records a lien that `lienSaleGuard` enforces on sales until `release_lien`.

## Negative / guard path

Denials return specific reasons with an FSA/micro fallback; `EMERGENCY_MICRO_LOAN_CAP_CENTS` caps distress draws; covenant failure finalization is handled in `covenantsNight`; caller-supplied rating/price arguments are ignored in engine decision functions.

## Source citations

- `src/farmbench/engine/credit.ts#creditDecision`, `#creditRateBps`
- `src/farmbench/engine/finance.ts#issueTermLoan`, `#borrowOperatingLine`, `#serviceDueTermLoans`
- `src/farmbench/engine/lender.ts#checkLenderCovenants`, `#borrowingBaseFromState`, `#lienSaleGuard`
- `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `#settlementSweepsNight`, `#covenantsNight`

## Findings

No stage-specific finding.
