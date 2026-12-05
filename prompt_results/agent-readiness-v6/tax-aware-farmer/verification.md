# 51 verification — manual, runtime NOT re-probed

No bash/tests/lint/`lat check`/providers run. Seed `--seed 1`, single ruleset (`README.md:13` committed-artifact), 365-day horizon recorded only. Claims source-verified unless labelled.

## Chain traced
`TOOL_REGISTRY` (`registry.ts:584`, dup throw `:645`) → `providerVisibleTools:771`/`exportToolSchemas:837` → `availableToolsForState:745` → `normalizeToolArgKeys` (`registry-types.ts:358`) → `validateToolArgs` (`tool-validation.ts:106`) → `invokeTool` (`dispatcher.ts:967,1362`) → `finance-tax.ts`/`finance-filings.ts`/`finance.ts`/`observe.ts`/`machinery.ts`/`structures.ts`/`leases.ts`/`inputs.ts` → `tax.ts` (`taxElectionState:122`, `validateTaxElection:171`, `applyTaxElection:243`, `stateDerivedTaxPosition:318`, `postUnderpaymentPenalty:737`, `postLandSaleGain:890`, `applyPendingAssetSaleGains:1054`, `postTaxDepreciationNight:499`) + `calibrated-finance.ts:419 CALIBRATED_TAX` → Night finance (`finance-system.ts:172-207` order; `tax-audit-night.ts:24`, `obligations-night.ts:512 propertyTaxNight`, `lending-night.ts:140`, `financial-lifecycle.ts:393-394`) → `buildObservation` (`observe.ts:2965`) → `postLedgerEntry` (`ledger.ts:147`), `closePeriod:502/trialBalanceCents:424` → `computeNav` (`scoring.ts:782`) → `assertStateInvariants` (`invariants.ts:118`).

## Symbol/caller checks (grep)
Live: calibrated tax helpers (tax.ts callers); `recordPurchaseBasis` (equipment-acquisition, leases, tax Night reconstruction — double-count F-TAX-02); `applyTaxElection/TAX_ELECTION_PREFIX/recordedTaxElectionAssetClass` (finance-tax, consultation); filing/Night penalty symbols; `applyPropertyTax`; land+asset gain symbols; statement builders (`buildFinancialReport/buildBalanceSheetReport/buildCashFlowReport` → observe/finance-tax/farm-plan; `profitAndLossCents` via `balanceSheetCents:454`). Exported-only/partial: `expensingDeductionCents` helper (`tax.ts:405`) — grep showed filing path uses election state, helper itself not separately traced to filing (position uses `expensingDeductionCents` field) — recorded, not claimed dead. `parcelClosingCostsCents`: no caller found in greps run (F-TAX-08).

## Docs read (selective)
`lat.md/finance.md` (Ledger/Night/Obligations/Lifecycles), `tool-plumbing.md`, `livestock-systems.md` (common plumbing), `README.md`, `CHANGELOG.md`. Prompt-named `agent-readiness.md/remediation-state.md/code-quality-improvements.md/navigation.md` absent under `lat.md/` (glob). `lat_locate` sampled queries: no matches; direct reads used.

## Gates
Exposed ✓ Reachable ✓ Executed ✓ Effective ~ (F-TAX-01/02/05) Observable ~ (F-TAX-03/04) Settled ✓ Repeatable ~ Economical not verifiable.
Overall **Partially functional**; technical **partially supported**; economic **not demonstrated (benefit overstated until F-TAX-02 fixed)**. No runtime success claimed.
