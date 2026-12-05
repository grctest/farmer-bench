# Verification — liquidity-manager farmer (34)

Seed/rulesetId/opening scenario: not re-probed (runtime execution prohibited by operator constraints; no provider authorised). Horizon 365d. No tests/lint/typecheck/lat-check/scripts were run — this file records manual source verification only and claims no runtime success.

## Documents read ( §1 list, selective offsets where noted )

- Prompt: `prompts/scenario-prompts/34-liquidity-manager-farmer.md` (full, 79 lines).
- Root: `README.md` (full), `CHANGELOG.md` (lines 1-48).
- `lat.md/finance.md` (full), `lat.md/finance-night.md` (full), `lat.md/scoring.md` (1-60), `lat.md/invariants.md` (1-45), `lat.md/tool-domains.md` (1-60), `lat.md/tool-plumbing.md` (System tool groups §, 49-60), `lat.md/enterprise-economics.md` (Upkeep/insurance/lending §, 25-44), `lat.md/land-water.md` (1-45, Leases §).
- `lat.md/tool-catalog.md`: targeted greps attempted; the file's long lines exceeded the grep wrapper limit, so catalog claims in this audit rest on registry source (owners named in §4) rather than catalog prose. Recorded as a verification limit, not silently skipped.
- Prompt-named `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`: **absent** from the `lat.md/` directory listing (61 entries read directly) — see L34-L2. `lat_locate`/`lat_section` returned no matching sections for tested queries, so direct reads were used per prompt §2 fallback.

## Source traced (exact symbols)

Registry/dispatcher: `tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#exportToolSchemas/#availableToolsForState/#REQUIRED_TOOL_ARGS`, `tools/registry/finance.ts#financeToolEntries` (+ get_credit_status/get_lender_status/get_upcoming_obligations/project_cash_flow/borrow/repay/micro/refinance handlers), `tools/registry/finance-credit.ts#financeCreditToolEntries` (request_credit/file_lender_package/pledge/release/pay_off_lien/aliases), `tools/registry/observability.ts#getNavBreakdown`, `tools/registry/observe.ts#get_financial_report`, `tools/registry/profit-levers.ts#profitLeversToolEntries`, `tools/registry/schema-extras.ts#schemaWithExtraArgs`, `tools/input-schema-fallbacks.ts#fallbackArgKeysFor/#COMMON_TOOL_ARG_KEYS/#V3_HANDLER_ARG_KEYS` (whatIf keys verified lines 651-659), `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool/#invokeToolCore` (invariant rollback, idempotency, 3-strike locks).

Engine: `engine/finance.ts#borrowOperatingLine/#repayOperatingLine/#issueTermLoan/#accrueInterest/#accrueTermLoanInterest/#accrueEmergencyMicroInterest/#serviceDueTermLoans/#syncDebt/#requestEmergencyMicro/#settleDueCreditDisbursements`; `engine/credit.ts#creditDecision/#creditProductAvailable/#creditRateBps/#EMERGENCY_MICRO_LOAN_CAP_CENTS/#emergencyMicroDistressReason/#applyOverdraftDistress/#lenderStandingTermFactor/#withCovenantMarker/#COVENANT_NEW_DEBT_MARKER`; `engine/calibrated-finance.ts#CALIBRATED_LENDERS/#commercialDenialReason`; `engine/lender.ts#LENDER_COVENANTS/#COVENANT_THRESHOLDS/#checkLenderCovenants/#covenantRemedy/#borrowingBaseCents/#eligibleCollateralCents/#recordCollateralPledge/#recordLienRelease/#lienSaleGuard/#warehouseReceiptKey/#rolloverOperatingLine/#covenantInputsFromState`; `engine/finance-system.ts#createFinanceSystem`; `engine/finance/lending-night.ts#interestAccrualNight/#settlementSweepsNight/#covenantsNight`; `engine/finance/obligations-night.ts#upcomingObligationItems`; `engine/financial-report.ts#buildCashFlowReport`; `engine/ledger.ts#postLedgerEntry/#assertLedgerBalanced`; `engine/scoring.ts#computeNav/#scoreFarmRun/#bankruptcyReason`; `engine/state/invariants.ts#assertStateInvariants`; `engine/observe.ts#buildObservation` + `observe-views.ts` cashFlow slice; `providers/prompt.ts#selectPromptAlerts/#truncatePromptToFloor/#visibleToolNames`; `engine/consultation.ts#resolveProjectionArtifact`.

All §4 symbols named in the prompt were grep-verified to exist at the owners above (no missing-symbol inventions). `lienSaleGuard` callers grep-verified across 14 files (listed in 5-covenants.md). `new_debt_without_consent` removal absence grep-verified (2 hits total). `operatingLineCents:` assignments grep-verified (init + freeze only).

## Not verified / limits

- Runtime dispatch, Night ticking, prompt bytes, and any 365-day profitability: **not re-probed** (hard constraint). Dispatcher/handler claims are source-verified traces.
- Per-tool JSON fallback entries (`input-schema-fallbacks.json` minified, lines >64k): main whatIf keys verified via TS `V3_HANDLER_ARG_KEYS`; `tierCapCents/guaranteePct/baseRateBps` per-tool admission for `get_lender_status` not individually extracted — no finding rests on it.
- Sale-outlet parity: grep-reached outlets listed; an outlet added without the guard string would not be caught by this pass.
- `lat check` not run (prohibited); no source/tests/catalogs/config/lat.md/prompts modified. Writes confined to `prompt_results/agent-readiness-v6/liquidity-manager-farmer/`.

## Claim classification index

Source-verified: all stage traces, matrices, L34-H1…M8/L1 mechanics. Historical: V34-01/02/03 IDs and prompt "still open" notes (re-derived before use). Committed-artifact: README reference-year figures (Stage 7). Runtime-probed: none.
