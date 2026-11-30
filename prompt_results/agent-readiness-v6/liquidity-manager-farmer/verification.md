# Verification — liquidity-manager farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md`, `lat.md/land-water.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search unavailable; direct reads used.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579-633`, `#validationSchemaFor:234-253`; `runner/tool-validation.ts:43-76`; `runner/dispatcher.ts:1291`; `tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:675-696`, `#COMMON_TOOL_ARG_KEYS:704-862`, `#fallbackArgKeysFor:909`; `tools/registry/schema-extras.ts#schemaWithExtraArgs:20-46`.
- `tools/registry/finance.ts#project_cash_flow:873-924`, `#get_credit_status:938-1052` (what-if gate `:991-1022`, ignored args `:1008-1022`), `#get_lender_status:1059-1176` (what-if `:1096-1129`), `#get_upcoming_obligations`, `#borrow_operating_line:265`, `#repay_operating_line`, `#request_emergency_micro`, `#refinance_loan`; `tools/registry/finance-credit.ts#request_credit/#file_lender_package/#pledge_collateral/#release_lien`; `tools/registry/observability.ts#get_nav_breakdown`; `tools/registry/observe.ts#get_financial_report`.
- `engine/finance.ts#borrowOperatingLine/#repayOperatingLine/#issueTermLoan/#accrueInterest/#accrueTermLoanInterest/#accrueEmergencyMicroInterest/#serviceDueTermLoans/#syncDebt`; `engine/credit.ts#creditDecision/#EMERGENCY_MICRO_LOAN_CAP_CENTS/#applyOverdraftDistress`; `engine/calibrated-finance.ts`; `engine/lender.ts#LENDER_COVENANTS/#COVENANT_THRESHOLDS/#checkLenderCovenants/#covenantRemedy/#borrowingBaseCents/#eligibleCollateralCents/#lienSaleGuard`; `engine/finance-system.ts#createFinanceSystem`; `engine/finance/lending-night.ts`; `engine/finance/obligations-night.ts#upcomingObligationItems`; `engine/financial-report.ts#buildCashFlowReport`; `engine/ledger.ts`; `engine/scoring.ts#computeNav/#scoreFarmRun/#bankruptcyReason`; `engine/state/invariants.ts`.

## Method

Traced registry → schema/availability → validation → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants by direct reads. Re-opened the exact what-if branches and projection tool; verified mutating paths ignore caller rating/prime. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **V34-01 — SUBSTANTIALLY FIXED (Medium→Low).** Caller overrides confined to `whatIf`; `ignoredArgs` added.
- **V34-02 — STILL OPEN (Medium).** What-if covenant recomputation remains shape-identical.
- **V34-03 — STILL OPEN (Low).** Payables-only, strongly disclosed.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal ledger, both NAV bases, liabilities and solvency not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona solvency/profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`; changed files `src/farmbench/engine/credit.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance-credit.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
