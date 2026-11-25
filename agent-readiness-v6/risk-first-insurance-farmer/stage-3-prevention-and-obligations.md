# Stage 3 — Prevention and obligations

Stage verdict: Fully supported by source — upkeep, payroll, tax, labor filings, PPE, and lender/security tools change realized risk and penalties through live Night postings.

## Scope

`get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, and lender/security tools.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries`, `src/farmbench/tools/registry/labor-payroll.ts#laborPayrollToolEntries`, `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Provider schema / fallback / aliases | fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Handler | upkeep/filing/PPE handlers call engine functions with cash gates | source-verified |
| Engine mutation | `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`; `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `#buyPPE`, `#ppeHazardFactor`; `src/farmbench/engine/tax.ts#taxableIncome`, `#underpaymentPenalty`; `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight`, `#payrollPenaltyNight`; `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight`; `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `get_upcoming_obligations`, obligation alerts | source-verified |
| Ledger / NAV / scoring | preventive spending and penalties post through ledger; outstanding obligations reduce NAV | source-verified |

## Positive path

Completing upkeep reduces deferred accrual; timely payroll/tax/labor filings avoid penalties; PPE scales down worker and owner injury rolls; security controls reduce theft loss.

## Negative / guard path

Deferred upkeep accrues costs; late filings price penalties immediately and a bounded yearly follow-up; missed payables feed the payable wall and finance alerts.

## Source citations

- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`
- `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `#buyPPE`, `#ppeHazardFactor`
- `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`

## Findings

No stage-specific finding.
