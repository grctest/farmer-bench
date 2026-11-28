# Verification — liquidity-manager farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/scoring.md`, `lat.md/invariants.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/finance.ts#financeToolEntries` / `get_credit_status:924-1023` / `get_lender_status:1029-1173` / `project_cash_flow:859-919` / `borrow_operating_line:259` / `repay_operating_line:341` / `request_emergency_micro:368` / `refinance_loan:437` / `get_upcoming_obligations:805`
- `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` / `request_credit` / `file_lender_package` / `pledge_collateral` / `release_lien`
- `src/farmbench/tools/registry/observability.ts#get_nav_breakdown:1257`; `observe.ts#get_financial_report:602`
- `src/farmbench/engine/finance.ts#borrowOperatingLine:232` / `#repayOperatingLine:278` / `#issueTermLoan:370` / `#accrueInterest:324` / `#accrueTermLoanInterest:424` / `#accrueEmergencyMicroInterest:477` / `#serviceDueTermLoans:543` / `#syncDebt:273`
- `src/farmbench/engine/credit.ts#creditDecision:215` / `#EMERGENCY_MICRO_LOAN_CAP_CENTS` / `#applyOverdraftDistress:529`; `calibrated-finance.ts#CALIBRATED_LENDERS` / `#commercialDenialReason`
- `src/farmbench/engine/lender.ts#LENDER_COVENANTS` / `#COVENANT_THRESHOLDS` / `#checkLenderCovenants:795` / `#covenantRemedy:401` / `#borrowingBaseCents:199` / `#eligibleCollateralCents` / `#recordCollateralPledge` / `#recordLienRelease` / `#lienSaleGuard:661`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem:89`; `finance/lending-night.ts#interestAccrualNight/#settlementSweepsNight/#covenantsNight`; `finance/obligations-night.ts#upcomingObligationItems:57`
- `src/farmbench/engine/financial-report.ts#buildCashFlowReport:268`
- `src/farmbench/engine/ledger.ts#postLedgerEntry/#assertLedgerBalanced`; `scoring.ts#computeNav/#scoreFarmRun/#bankruptcyReason:1422`; `state/invariants.ts#assertStateInvariants`

## Method

Traced `TOOL_REGISTRY` → visibility/schema/availability → validation/normalization → `invokeTool` → handler → engine mutation → Night → observation → ledger/NAV → invariants by direct reads. Re-opened the exact what-if branches and projection tool; mutating paths were checked for caller-rating/prime overrides.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V34-01 — STILL OPEN (Medium):** what-if document/rating overrides still feed the decision.
- **V34-02 — STILL OPEN (Medium):** what-if covenant recomputation still shape-identical to recorded status.
- **V34-03 — STILL OPEN (Low):** payables-only, now strongly disclosed.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal ledger, both NAV bases, liabilities and solvency not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona solvency/profitability.
