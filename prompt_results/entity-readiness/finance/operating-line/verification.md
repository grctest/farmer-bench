# Verification — operating line

## Method

Source-first. Read `lat.md/*.md` (non-test) directly plus root `README.md`/`CHANGELOG.md`; then verified every cited symbol/tool name with `grep -rlw`/`grep -n` against `src/farmbench`. No `bun test`, no full check chain, no dispatcher probe, no live provider. No `src/`, `tests/`, catalog, config, `lat.md/` or `plan-prompt/` file was modified.

## Symbol/tool verification (grep)

| Cited | Result | Evidence |
|---|---|---|
| `borrowOperatingLine`, `creditDecision`, `DEFAULT_PRIME_PCT`, `EMERGENCY_MICRO_LOAN_CAP_CENTS` | present | `engine/finance.ts:230`, `engine/credit.ts:211,634,74` |
| `requestEmergencyMicro` | **absent** | 0 hits → F-05 |
| `issueTermLoan`, `accrueInterest`, `repayOperatingLine`, `syncDebt`, `serviceDueTermLoans`, `settleDueCreditDisbursements` | present | `engine/finance.ts:368,322,276,271,541,621` |
| `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY`, `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, `GUARANTEE_FEE_BPS` | present | `engine/lender.ts:55,69,77,650,663,965` |
| `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`, `recordDefaultReputation` | present | `engine/reputation.ts:18,75,81,93,209` |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `buildObservation` | present | `tools/registry.ts:401,541,607,519`; `runner/tool-validation.ts:39`; `tools/registry-types.ts:311`; `runner/dispatcher.ts`; `engine/observe.ts` |
| `get_credit_status`, `get_lender_status`, `borrow_operating_line`, `request_emergency_micro`, `refinance_loan`, `repay_operating_line`, `request_credit` | exactly one registration each | `grep -n "name: '<tool>'"` → one hit per tool |
| `issue_term_loan` | absent (not required) | 0 hits; term loan opened through `request_credit` |

## Trace completion

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → `engine/finance.ts`/`engine/credit.ts`/`engine/lender.ts` mutation → `engine/finance/lending-night.ts` → `engine/observe.ts` → `engine/ledger.ts`/`engine/scoring.ts` → `engine/state/invariants.ts` — all traversed with exact symbols; gaps recorded as F-01/F-03/F-05/F-09/F-12/F-13.

## Claims not made

No runtime success, no fixed-seed profit figure, no second-year persistence assertion, no dispatcher-path claim. Reference-year and changelog statements are labelled **committed-artifact**/**historical** only.
