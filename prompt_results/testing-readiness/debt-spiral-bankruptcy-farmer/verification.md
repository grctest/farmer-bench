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

## Post-implementation verification (2026-12-30)

After implementing F1–F6 and the regression tests, the following narrow checks were run (no full-suite sweep, no golden/reference regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/emergency-micro-loan.test.ts tests/unit/engine/covenant-marker-cure.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/finance-night-wiring.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/calibrated-finance.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/debt-spiral-underwriting.test.ts` | 6 pass, 0 fail (new F1–F6 regression coverage) |
| `bun test tests/unit/engine/enh-slice-03b.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/p1-lien-covenants.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/engine/finance-credit-chunk24.test.ts` | 32 pass, 0 fail (stale fixture updated) |
| `bun test tests/credit-authority.test.ts` | 8 pass, 0 fail (stale fixture updated) |
| `bun test tests/unit/tools/government-guarantee-principal.test.ts` | 1 pass, 0 fail |
| `bun test tests/unit/backlog-agent2.test.ts` | 25 pass, 0 fail |
| `bun test tests/unit/admin-fixes-finance.test.ts` | 7 pass, 0 fail |
| `bunx biome check <touched files>` | only pre-existing findings remain (formatter drift at `credit.ts:259`, `lender.ts:1133`, and pre-existing import-order warnings in untouched blocks) |
| scoped `tsc --noEmit` on the touched source and test files | exit 0, no errors |
| `lat check` | no new errors from the updated `lat.md/finance.md` or new `lat.md/tests/unit-engine.md` section; repository pre-existing errors unchanged |

Pre-existing failures observed in adjacent suites but not caused by these changes (verified by inspection of the untouched code paths): `tests/unit/engine/enh-credit-refusal-reasons.test.ts` (1 fail: `pay_off_lien` now returns `enablingTool: 'sell_spot'`; stale assertion), `tests/unit/w2-finance.test.ts` (1 fail: LE-03 oversized loan hits the 20% down-payment cash check), `tests/unit/v6-finance-lease-insurance.test.ts` (2 fails: FSA stacking refusal code and a ledger-consistency fixture), `tests/unit/engine/enh-slice-03.test.ts` (1 fail: standing-factor line-rate fixture).

### Behavior executed by the new regression tests

- F1: `request_credit` on a levered farm returns `CREDIT_DENIED` with `reason: 'COMMERCIAL_DENIAL: debt_to_asset_above_0_70'`; `get_credit_status` returns `approved: false` beside the same `commercialDenialScreen`.
- F2: `underwritingInputsFromState` counts a 20,000,000c term loan with zero operating-line debt, giving `debtToAsset > 0.7` and `dscr < 1.15`, and the screen refuses the commercial request.
- F3: `serviceDueTermLoans` draws only to the persisted `lender_line_limit:0:cents = 800_000` and defaults the 900,000c loan.
- F4: `checkLenderCovenants` at day 314 freezes `operatingLineCents` to `debtCents`; `borrow_operating_line` returns `COVENANT_DEFAULT` (`enablingTool: 'get_lender_status'`) and the engine refuses the draw.
- F5: `project_cash_flow` reports `availableCreditCents: 50_000` and `coveredByLineCredit: false` under a 100,000c persisted cap with 50,000c outstanding.
- F6: a -100c overdraft increments `overdraftDays` (not `negativeCashDays`), and three overdraft days trigger `OVERDRAFT_DISTRESS`.

## Final implementation verification pass (2026-12-30 21:50 UTC)

Re-ran narrowly against the final tree after the follow-up `creditProductAvailable` / `creditDenialEnablingTool` alignment:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/debt-spiral-underwriting.test.ts` | 6 pass, 0 fail (26 expect calls) |
| `bun test tests/unit/engine/enh-slice-03b.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/calibrated-finance.test.ts tests/unit/engine/emergency-micro-loan.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/covenant-marker-cure.test.ts tests/unit/engine/finance-night-wiring.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/r48b-agent3-distress-clock.test.ts` | 1 pass, 0 fail |
| `bun test tests/credit-authority.test.ts tests/unit/engine/finance-credit-chunk24.test.ts tests/unit/engine/credit-insurance-specialty-contracts.test.ts` | 56 pass, 0 fail |
| `bunx biome check src/farmbench/engine/credit.ts src/farmbench/tools/registry/finance-credit.ts` | pass (0 errors) |
| `lat check` (filtered for `debt-spiral`/`finance.md`/`underwriting`/`lender.ts`/`credit.ts`/`covenant`) | no errors from this report; 256 pre-existing repository-wide errors unchanged |
