# Verification — tax-aware farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/machinery-labor.md`
- `lat.md/land-water.md`
- `lat.md/scoring.md`
- `lat.md/invariants.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/state-model.md`
- `lat.md/architecture.md`
- `lat.md/season-workflows.md`
- `README.md`
- `CHANGELOG.md`
- `docs/reference/scripted-year-baseline.json` (lens-id check)

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/finance.ts#financeToolEntries`
- `src/farmbench/tools/registry/finance-tax.ts#financeTaxToolEntries`
- `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries:82`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
- `src/farmbench/tools/registry/structures.ts#structuresToolEntries`
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX`
- `#section179DeductionCents`
- `#bonusDepreciationPct`
- `#macrsLifeYears`
- `#prepaidInputCapCents`
- `src/farmbench/engine/tax.ts#taxElectionState:105`
- `#recordedPurchaseBasisCents:67`
- `#stateDerivedTaxPosition`
- `#validateTaxElection:153-208`
- `#taxableIncome`
- `#estimatedTaxDue`
- `#cashBasisTaxableIncome`
- `#depreciationExpenseCents`
- `#expensingDeductionCents`
- `#depreciationScheduleCents`
- `#TAX_FILING_THRESHOLD_CENTS`
- `#underpaymentPenalty`
- `#postUnderpaymentPenalty:613`
- `#landSaleGainCents`
- `#postLandSaleGain`
- `#applyPendingAssetSaleGains:912`
- `src/farmbench/engine/property-tax.ts#applyPropertyTax`
- `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`
- `#parcelCapitalGainCents`
- `src/farmbench/engine/finance-system.ts#createFinanceSystem`
- `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight:55-60`
- `src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight`
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`
- `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `#closePeriod`
- `#trialBalanceCents`
- `#profitAndLossCents`
- `#balanceSheetCents`
- `#cashFlowCents`
- `src/farmbench/engine/financial-report.ts#buildFinancialReport`
- `#buildBalanceSheetReport`
- `#buildCashFlowReport`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`
- `#namedDeadlines`
- `src/farmbench/engine/scoring.ts#computeNav:757`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- TAX-01 — STILL OPEN (source-verified). `validateTaxElection:153` still pushes every caller election key to `ignoredArgs`.
- TAX-05 — STILL OPEN (source-verified + committed-artifact). No tax lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- TAX-02 — STILL OPEN (source-verified). `tax-audit-night.ts:55-60` still checks only income underreporting.
- TAX-03/04 — CLOSED (re-verified). Statement tools and disposal-gain posting are live.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
