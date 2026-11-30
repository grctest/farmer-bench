# Verification — tax-aware farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/machinery-labor.md`, `lat.md/land-water.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry/finance.ts#financeToolEntries`; `tools/registry/finance-tax.ts#financeTaxToolEntries:78,136,308,366,385`; `tools/registry/finance-filings.ts#financeFilingsToolEntries`; `tools/registry/observe.ts#observeToolEntries`; `tools/registry/machinery.ts#machineryToolEntries`; `tools/registry/structures.ts`, `tools/registry/leases.ts`, `tools/registry/inputs.ts`; `engine/calibrated-finance.ts#CALIBRATED_TAX/#section179DeductionCents/#bonusDepreciationPct/#macrsLifeYears/#prepaidInputCapCents`; `engine/tax.ts#stateDerivedTaxPosition/#validateTaxElection:153/#taxableIncome/#estimatedTaxDue/#cashBasisTaxableIncome/#depreciationExpenseCents/#expensingDeductionCents/#depreciationScheduleCents/#TAX_FILING_THRESHOLD_CENTS/#underpaymentPenalty/#postUnderpaymentPenalty/#landSaleGainCents/#postLandSaleGain/#taxElectionState:104/#recordedPurchaseBasisCents/#applyPendingAssetSaleGains`; `engine/property-tax.ts#applyPropertyTax`; `engine/parcel-transfers.ts#parcelClosingCostsCents/#parcelCapitalGainCents`; `engine/finance-system.ts#createFinanceSystem`; `engine/finance/tax-audit-night.ts#taxAuditNight:55-73`; `engine/finance/obligations-night.ts#propertyTaxNight`; `engine/finance/lending-night.ts#settlementSweepsNight`; `engine/financial-lifecycle.ts#advanceFinancialLifecycles`; `engine/ledger.ts#postLedgerEntry/#closePeriod/#trialBalanceCents/#profitAndLossCents/#balanceSheetCents/#cashFlowCents`; `engine/financial-report.ts#buildFinancialReport/#buildBalanceSheetReport/#buildCashFlowReport`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#noticeEnablingTool/#namedDeadlines`; `engine/scoring.ts#computeNav`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES`; `runner/lifecycle-drivers-environmental.ts:1746`; `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night order (audit/property tax/settlement sweeps/lifecycles) → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`. Caller election controls were treated as claims to prove, not assume.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- TAX-05 — **RESOLVED** (lane `v6-tax-aware-farmer` now exists at `persona-lanes.ts:91`; it is a `proxy:true` 90-day synthetic-lot lane, not a filing-priced lane).
- TAX-01 — **STILL OPEN** (`tax.ts:153-208` ignores caller election keys). TAX-02 — **STILL OPEN** (`tax-audit-night.ts:55-73`).
- TAX-03/04, basis recording — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, taxes due, penalties and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- With no election mutation and a synthetic-lot proxy lane, tax efficiency cannot be price-estimated from source.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`; changed files `src/farmbench/engine/tax.ts`, `src/farmbench/engine/finance/tax-audit-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance-tax.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
