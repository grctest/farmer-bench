# Verification

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for `prompts/testing_prompts/03-debt-spiral-bankruptcy-farmer.md`.

## Evidence classes

- `runtime-probed`: executed against the current tree with `bun`, using `createRun({ seed: 1 })` / `buildStartingState(catalog)`, direct engine calls and registry tool invocation. No live model provider was used.
- `source-verified`: symbol/file resolution and code-path review where a branch was not exercised at runtime.
- `unit-test-confirmed`: existing suite re-run (33 pass, 0 fail across `tests/unit/engine/emergency-micro-loan.test.ts`, `covenant-marker-cure.test.ts`, `finance-night-wiring.test.ts`, `calibrated-finance.test.ts`).

## Probe method

Probe scripts were written under `/tmp` and executed from the repo root with `bun`:

- `bun /tmp/probe_debt.ts` — `creditDecision` matrix, `ratingFromSignals`, `creditProductAvailable`, `commercialDenialReason`, `fsaFallbackProduct`, emergency-micro cap/first draw, covenant day-306/313/314 flow, lien guard chain, `insolvencyRecovery`, `isInsolvent`.
- `bun /tmp/probe_debt2.ts` — `request_credit` paths, `accrueInterest` / `accrueEmergencyMicroInterest` timing, `applyOverdraftDistress`, payable wall, `project_cash_flow`, full Night composer, `bankruptcyReason` thresholds/precedence, `scoreFarmRun`, snapshot, dispatcher `BANKRUPT` gate, disposal and recovery, covenant-default consequence check.
- `bun /tmp/probe_debt3.ts` — commercial-screen behaviour on a levered farm, `get_credit_status`, `serviceDueTermLoans` draw against a persisted 800,000c line cap.
- `bun /tmp/probe_debt4.ts` — same-clock Night replay posting diff (identifies which passes are per-tick accruals).
- `bun /tmp/probe_debt5.ts` — forced-basis snapshot, dispatcher refusal of `repay_term_loan` after `loan_default`, reason precedence, solvency readout.
- `bun /tmp/probe_debt6.ts` — observation `finance.emergencyLoan` and forced-window deadline publication.
- `bun /tmp/probe_debt7.ts` — covenant breach marker names, day-275 rollover freeze and post-freeze draw refusal.

No files under `src/`, `tests/`, `catalogs`, config or `lat.md/` were modified. Only the six report files in this directory were overwritten.

## Source symbol anchors

All prompt-cited symbols resolve to an exported declaration in the named file; occurrence counts are identifier matches across `src/farmbench/**/*.ts`.

| Anchor | Exported | Occurrences |
|---|---|---|
| `src/farmbench/engine/finance.ts#borrowOperatingLine` | yes | 8 |
| `src/farmbench/engine/finance.ts#issueTermLoan` | yes | 9 |
| `src/farmbench/engine/finance.ts#accrueInterest` | yes | 5 |
| `src/farmbench/engine/finance.ts#repayOperatingLine` | yes | 5 |
| `src/farmbench/engine/finance.ts#serviceDueTermLoans` | yes | 3 |
| `src/farmbench/engine/credit.ts#creditDecision` | yes | 12 |
| `src/farmbench/engine/credit.ts#ratingFromSignals` | yes | 4 |
| `src/farmbench/engine/credit.ts#creditProductAvailable` | yes | 10 |
| `src/farmbench/engine/credit.ts#applyOverdraftDistress` | yes | 3 |
| `src/farmbench/engine/credit.ts#emergencyMicroLoanInterestCents` | yes | 6 |
| `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` | yes | 8 |
| `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` | yes | 17 |
| `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason` | yes | 6 |
| `src/farmbench/engine/lender.ts#LENDER_COVENANTS` | yes | 4 |
| `src/farmbench/engine/lender.ts#checkLenderCovenants` | yes | 3 |
| `src/farmbench/engine/lender.ts#covenantRemedy` | yes | 4 |
| `src/farmbench/engine/lender.ts#borrowingBaseCents` | yes | 11 |
| `src/farmbench/engine/lender.ts#recordCollateralPledge` | yes | 5 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | 41 |
| `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` | yes | 8 |
| `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | yes | 12 |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | 7 |
| `src/farmbench/engine/fsa.ts#liquidationPriority` | yes | 3 |
| `src/farmbench/engine/fsa.ts#debtDischarge` | yes | 2 |
| `src/farmbench/engine/fsa.ts#fsaPaymentCents` | yes | 5 |
| `src/farmbench/engine/scoring.ts#bankruptcyReason` | yes | 22 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | 26 |
| `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | yes | 6 |

## Source files cited

- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/lender.ts` — present
- `src/farmbench/engine/finance/obligations-night.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/fsa.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/nav.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/invoke-guards.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/finance-credit.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `README.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Key recorded gate codes

| Gate | Code(s) observed |
|---|---|
| Government-direct credit without commercial denial | `COMMERCIAL_DENIAL_REQUIRED` (fallback `government_guaranteed`, lag 14) |
| Government-direct credit with unscreened denial | `NO_COMMERCIAL_DENIAL` |
| Government-direct credit missing filings | `FILING_REQUIRED` |
| Equipment term on rating C | `RATING_TOO_LOW` |
| Storage facility without new storage | `NEW_STORAGE_REQUIRED` |
| Supplier credit with hold | `SUPPLIER_HOLD` |
| Emergency micro on healthy farm | `NOT_ELIGIBLE` / `NO_DISTRESS` |
| Emergency micro while another is open | `PRECONDITION_FAILED` / `OPEN_EMERGENCY_LOAN` |
| Pledged collateral sale | `SALE_REQUIRES_LIEN_RELEASE` |
| Draw after day-275 freeze | `LOAN_LIMIT_EXCEEDED` |
| Terminal mutation on bankrupt run | `BANKRUPT` |

## Summary

- Anchors checked: 28; missing: 0; unexported: 0.
- Runtime probes executed: 7 scripts + 33 unit tests (all pass).
- Findings recorded: 6 (see [findings-and-fixes.md](findings-and-fixes.md)).
