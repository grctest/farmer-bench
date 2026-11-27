# Findings and fixes — debt-spiral / bankruptcy farmer

Severity-ranked from current source tracing plus real seed-1, provider-free probes. **Critical** = crashes the run or lets an agent mint/borrow without limit; **High** = a documented gate is bypassable or misleads the agent into an unrecoverable state; **Medium** = survivable drift, dead calibration or missing remedy guidance. Status of prior findings is re-derived against the current tree, not copied from the audits (which were edited concurrently with this analysis).

## Summary of what held

- **Terminal gate is sound.** `bankruptcyReason` (`src/farmbench/engine/scoring.ts:824`) is genuinely shared by snapshots (`facade.ts:298-305`), the dispatcher (`dispatcher.ts:994-995`), scoring (`scoring.ts:428`), phase advance (`phase-advance.ts:300`) and scripted drivers. Probes returned `BANKRUPT` for every mutation, `OK` for `get_*` reads, a forced NAV basis, and a frozen clock.
- **Payable wall gives real advance warning.** `upcomingObligationItems` (`finance/obligations-night.ts:54`) grew from one 450,000c rent item to include two 500,000c micro term loans before they were due; `project_cash_flow` computed a −1,950,000c projection before the Night that failed the lease payment.
- **Interest/distress post once.** 5,000,000c line → 5,001,096c after one Night, matching the direct `accrueInterest` call; micro interest 500,000 → 540,000 only at day 10; overdraft distress charged 10,000c once at the 3-day gate.
- **Micro-credit principal cap works per draw** (2,000,000 requested → 500,000 drawn, 1,500,000 `cappedCents`).
- **Government-direct cap and denial gate work** once a denial is actually on record (900M → 40M cap, rate 538 bps).
- **`lienSaleGuard` works where wired** — `sell_spot` with a pledged lot returned `SALE_REQUIRES_LIEN_RELEASE` and succeeded after `release_lien`.
- **Insolvency priority/discharge helpers compute correctly** when reached (`insolvencyRecovery` returned the documented order and 900,000c recovery/discharge).
- **No double-post, no negative-NAV leak** observed in any Night probe.

---

## F-01 — Critical — Uncapped commercial term credit; calibrated denial screen computed but non-binding

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#request_credit` (`:159-207`, `:236-316`), `src/farmbench/engine/credit.ts#creditDecision` (`:180-266`), `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason` (`:441`).
- **Evidence:** `request_credit {equipment_term, 900000000, rating:'A'}` → `OK`, 1050 bps, no `commercialScreen`; day 4 disbursed 900,000,000c cash with NAV ~10M and **no bankruptcy reason** (term-loan liability offsets the cash 1:1). `productCapCents` is `Infinity` for `equipment_term` (`:166`); `screen` from `commercialDenialReason` is only attached to `data` (`:297`); `dscr: 1.2` is hard-coded (`:182`).
- **Fix (prose):** in `request_credit`, set per-product caps from `CALIBRATED_LENDERS` for *all* products; derive working-capital/debt-to-asset/DSCR from live state; treat non-null `commercialDenialReason(...)` as a denial and route `fsaFallbackProduct(...)` into the fallback; add `enablingTool:'record_credit_denial'` to `CREDIT_DENIED`. Add a published per-product maximum to `credit.ts#creditDecision` so direct engine callers are capped too. Regression: a 900M equipment-term request is denied or capped and a DSCR-failing farm is denied.
- **agent-readiness-v2 relevance:** **LE-03** (`land-expansion-leasing-farmer/findings-and-fixes.md`) — partially stale: caps/screen are now *called* but not binding for commercial products; core gap stands. `perennial-orchard-vineyard-farmer/findings-and-fixes.md` also notes approval is disconnected from repayment capacity.

## F-02 — Critical — Covenant default writes an invalid sentinel and crashes invariants

- **Where:** `src/farmbench/engine/lender.ts#checkLenderCovenants` `:663` (`defaultedLoanId:'COVENANT'`), `src/farmbench/engine/state/invariants.ts:727-732`.
- **Evidence:** with one `lender_doc:` filed, day 310 breach posts a 100,000c waiver; day 311 sets `defaultedLoanId:'COVENANT'`; `assertStateInvariants` throws `defaulted loan must remain in finance state`. No real loan has that id.
- **Fix (prose):** replace the sentinel with a dedicated `covenantDefault: true` flag on `FinanceState` (`src/farmbench/engine/state/finance-state.ts`) validated by `assertStateInvariants`, or point `defaultedLoanId` at an actual term loan. Keep `COVENANT_DEFAULT` notice. Regression: file package → breach at 306 → advance past 306 → invariants pass and `bankruptcyReason === 'loan_default'`.
- **agent-readiness-v2 relevance:** **LE-05** (`land-expansion-leasing-farmer/findings-and-fixes.md`) — sentinel half confirmed; the "no `lender_doc` writer" half is now stale because `file_lender_package` exists.

## F-03 — High — `file_lender_package` cannot file the documents `get_lender_status` asks for

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` `:332-337` (`known` set) vs `src/farmbench/engine/lender.ts:40-47` (`LENDER_PACKAGE_DOCUMENTS`).
- **Evidence:** filing all six required ids plus three aliases returned `OK` with only 4 accepted; `lenderPackageStatus` still `missing: [balance_sheet, prior_year_tax_return, insurance_proof, lease_copies, crop_plan]`; `operatingLineRollover` → `PACKAGE_INCOMPLETE`; `get_lender_status` repeats the unfileable list with no hint.
- **Fix (prose):** derive the tool's `known` set from `LENDER_PACKAGE_DOCUMENTS`; add explicit alias mapping (`financial_statements→balance_sheet`, `tax_returns→prior_year_tax_return`, and real writers for `insurance_proof`, `lease_copies`, `crop_plan`); return rejected ids in `data`; add `enablingTool:'file_lender_package'` and the accepted id list to `get_lender_status` missing entries.
- **agent-readiness-v2 relevance:** extends **LE-01/LE-05**; the vocabulary mismatch itself is **not recorded in v2** — new to this lens.

## F-04 — High — Lien guard bypass on pledged machinery / land / livestock

- **Where:** `src/farmbench/engine/lender.ts#lienSaleGuard` (`:447`); wired only in `src/farmbench/tools/registry/markets.ts:169,1008` and `market-channels.ts:218`. Missing in `src/farmbench/tools/registry/machinery.ts#sell_machine` (`:358`), `src/farmbench/tools/registry/leases.ts#sell_land` (`:296`), `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- **Evidence:** dispatcher `pledge_collateral {collateralId:'utility_tractor_75'}` → `OK`; `sell_machine {machineId:'utility_tractor_75'}` → `OK`, proceeds 538,264c. By contrast `sell_spot` with a pledged lot → `SALE_REQUIRES_LIEN_RELEASE`.
- **Fix (prose):** call `lienSaleGuard(state.programsState?.applications ?? [], collateralId)` at the top of every asset-sell handler (machine id, parcel id, herd/product id), returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'`. Regression: pledge then sell each asset kind → guarded; after `release_lien` → allowed.
- **agent-readiness-v2 relevance:** `adaptive-strategy-switching-farmer/stage-5-pivot-exit-and-rescope.md` item 4 (S6) records this exact bypass. `land-expansion-leasing-farmer/stage-2-capital.md` says the guard is live — true only for the crop/livestock sale paths it traced.

## F-05 — High — Pledge reports borrowing headroom but cannot raise the operating line

- **Where:** `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` `:485` reports `borrowingHeadroomCents`; `src/farmbench/engine/finance.ts#borrowOperatingLine` `:37-42` caps at fixed `operatingLineCents`; `src/farmbench/tools/registry/finance.ts:1028` uses `borrowingBaseCents` only in the status calculator. Only line writers: `scenario.ts:414` (creation), `lender.ts:711` (freeze).
- **Evidence:** pledge 1,000,000c → `borrowingHeadroomCents:600000`, yet `borrow_operating_line 5,000,001` → `INVALID_AMOUNT`.
- **Fix (prose):** have `pledge_collateral` raise `operatingLineCents` by `pledgedCollateralHeadroomCents(funds)` subject to a published cap, or add an `increase_operating_line` tool; make `borrowOperatingLine` cap against `min(operatingLineCents, borrowingBaseCents(...))` so a shrinking collateral base can tighten draws.
- **agent-readiness-v2 relevance:** **LE-04** (`land-expansion-leasing-farmer/findings-and-fixes.md`) — still open; the headroom readout is new but non-functional.

## F-06 — High — Distress rating downgrade is bypassable by a caller-supplied rating

- **Where:** `src/farmbench/engine/credit.ts#applyOverdraftDistress` (`:414-477`, downgrade at `:453-460`); `src/farmbench/tools/registry/finance-credit.ts#request_credit` `:131-132` (`stringArg(input,'rating') || creditRatingFromApplications(...)`); `credit.ts#creditProductAvailable` (`:482`) rating-D gate is not consulted by the tool.
- **Evidence:** engine distress probe: rating marker B→C and `OVERDRAFT_DISTRESS` notice fire correctly. But `request_credit` approves `rating:'A'` applications regardless of the stored C marker (900M probe), so the economic consequence of distress is nil.
- **Fix (prose):** in `request_credit`, ignore caller `rating`; derive it from `creditRatingFromApplications` and enforce `creditProductAvailable`. Make `get_credit_status` read the current rating from state ( calculator values under `assumptions`). Regression: distress downgrade → a rating-B-only product is denied until the rating recovers.
- **agent-readiness-v2 relevance:** **LE-01** (argument-driven status tools) and **LE-03** overlap; no v2 finding isolates the distress-downgrade bypass — new to this lens.

## F-07 — Medium — No cumulative micro-credit ceiling; distress notices omit remedies

- **Where:** `src/farmbench/tools/registry/finance.ts#request_emergency_micro` (`:195-271`); `src/farmbench/engine/credit.ts#emergencyMicroLoanDrawCents` (`:284`) caps per draw only; `applyOverdraftDistress` notice (`:461-477`).
- **Evidence:** two consecutive 500,000c draws both `OK`; capCents reported but no run-level counter. The `OVERDRAFT_DISTRESS` notice names the fee and downgrade but not `repay_operating_line`/`pay_payroll`/`refinance_loan`.
- **Fix (prose):** track cumulative micro draws in `programsState.funds` and cap them per run; add `enablingTool` hints to the distress notice and observation alert.
- **agent-readiness-v2 relevance:** **LE-12** fixed the *interest* overcharge (` finance.ts:266-298`); the remaining per-draw-only cap and missing remedy hints are not recorded in v2.

## F-08 — Medium — Payable wall excludes inflows and never names the failure remedy

- **Where:** `src/farmbench/tools/registry/finance.ts:882` (description), `:931` `project_cash_flow`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`:54-261`).
- **Evidence:** wall correctly shows rent/term-loan items and a −1,950,000c projection; but `mandatory_payment_failure` is pushed as an overdue item with no `enablingTool`, and approved claims/grants are excluded by design.
- **Fix (prose):** add an `inflows` section or `netProjectedBalanceCents`; attach `enablingTool` per obligation kind; surface a `get_financial_status` with `negativeCashDays`/`insolventDays`/`mandatoryPaymentFailure` and the closest bankruptcy threshold.
- **agent-readiness-v2 relevance:** `risk-first-insurance-farmer/stage-6-settlement.md` item 5 (no receivables preview) and `land-expansion-leasing-farmer/stage-7-settlement-and-profit.md` (wall works); confirmed.

## F-09 — Medium — Night ordering: disbursement after maturity; distress reads yesterday's counter

- **Where:** `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` `:55-56` (service before disbursement), `#covenantsNight` `:106` (distress) vs `:115-120` (counter updates).
- **Evidence:** a disbursement landing on a maturity day cannot prevent default; the 3-day distress fee and 5-day terminal counter observe the previous Night's `negativeCashDays`. No double-post observed, but the lag is real.
- **Fix (prose):** run `settleDueCreditDisbursements` before `serviceDueTermLoans` (or defer maturity one day); compute counters before distress/payment-failure promotion; add a regression with a same-night disbursement and a 3-day overdraft.
- **agent-readiness-v2 relevance:** `land-expansion-leasing-farmer/stage-2-capital.md` "Same-night disbursement/maturity ordering" — independently recorded; confirmed here.

## F-10 — High — Insolvency priority/discharge only reachable through an unwired helper

- **Where:** `src/farmbench/engine/fsa.ts#isInsolvent/:4`, `#liquidationPriority/:27`, `#debtDischarge/:42`, `#insolvencyRecovery/:72`; `src/farmbench/engine/scoring.ts#terminalSettlementPayout/:739` (calls `insolvencyRecovery` at `:756`); **no caller of `terminalSettlementPayout` in `src/`**.
- **Evidence:** the helper returns the correct priority order and discharge arithmetic, but live bankrupt scoring uses `forcedLiquidationBreakdown` haircuts only; `lat.md/information-programs#Insolvency and support`'s "feeds the terminal settlement" claim is not true of the shipped game loop.
- **Fix (prose):** call `terminalSettlementPayout` from `scoreFarmRun`'s bankrupt branch (or season attempt finalization) and publish its `insolvency` object; otherwise remove the documentation claim and public exports. Regression: a `loan_default` result carries a priority-ordered insolvency breakdown.
- **agent-readiness-v2 relevance:** **RF-12** (`risk-first-insurance-farmer/stage-6-settlement.md` and `findings-and-fixes.md`) — still open with the nuance that the helper now composes correctly but remains uncalled.

## F-11 — Medium — No pre-terminal cure for `mandatoryPaymentFailure`; refinance drops micro charge marker

- **Where:** `src/farmbench/engine/finance.ts#serviceDueTermLoans` `:366-370` (never clears `defaultedLoanId`), `src/farmbench/engine/scoring.ts#bankruptcyReason` `:825-830` (sticky markers), `src/farmbench/engine/facade.ts:269-274` (freeze); `src/farmbench/tools/registry/finance.ts#refinance_loan` `:305-311` (replacement omits `microInterestChargedThroughDay`). No `pay_obligation`/`cure_payment_failure` tool exists.
- **Evidence:** pre-terminal `repayOperatingLine` cleared debt and `bankruptcyReason` returned `null`; post-terminal all mutations return `BANKRUPT` and the clock is frozen. Recovery before the gate works; after it is impossible by design (correct), but the *pre-terminal* payment-failure cure is missing.
- **Fix (prose):** add `pay_obligation`/`cure_payment_failure` that clears `mandatoryPaymentFailure` when `bankruptcyReason` is still null; clear a matching `defaultedLoanId` when its loan is fully paid (pre-terminal); preserve `microInterestChargedThroughDay` in `refinance_loan`; publish a labelled recovery opportunity in `buildObservation` while `negativeCashDays > 0`.
- **agent-readiness-v2 relevance:** extends `land-expansion-leasing-farmer/stage-7-settlement-and-profit.md` ("a leveraged agent can be failed by mechanics, not strategy"); no v2 finding covers the missing cure path — new to this lens.

---

## Note on current-tree drift

Several v2 statements were stale during this audit because source files were being edited concurrently (97 modified files reported by `git status`). Specifically: `file_lender_package` now exists; `commercialDenialReason`/`CALIBRATED_LENDERS` now have call sites; government products are capped; `insolvencyRecovery` is composed inside `terminalSettlementPayout`; and `checkLenderCovenants` is called from the Night pass. Each finding above was re-derived from the code and runtime output captured during this session, with v2 cited only where it corroborates a still-present gap.
