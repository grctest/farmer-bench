# 10 — NAV, resale and repeatability

## Verdict

**Fully functional** — the asset capital books once in the `automation` NAV bucket and cash once in the purchase ledger; resale is live; the state survives a year boundary.

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| NAV bucket | `scoring.ts#automationCapitalCents` → `RawNavSums.automation` → `NavBreakdown.automationAssets` | `round(capitalCents * conditionPct / 100)`; at 100% = 3,200,000¢ | source-verified |
| NAV basis | `scoring.ts` `automationAssets` basis label; `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6`; raw basis 1 | holding basis at par, forced-liquidation at 60% | source-verified |
| Not double-counted | machinery NAV = `machines[].resaleValueCents`; structures NAV = `structures[]` + infra; power has no capital bucket | automation is its own bucket only | source-verified |
| Purchase posting | `buyAutomationAsset` debit `equipment` / credit `cash`, recomputed `finance.cashCents` | one balanced entry; no second posting | source-verified |
| Maintenance posting | `chargeAutomationAnnualMaintenance` debit `utilities` / credit `cash`, `lastMaintenanceYearIndex` stamp | once per crop year per asset; `AUTOMATION_MAINTENANCE` notice | source-verified |
| Service posting | `serviceAutomationAsset` debit `equipment` / credit `cash` pro-rata | once per service call | source-verified |
| Resale | `automation-assets.ts#sellAutomationAsset` + `operations.ts` `sell_automation` (order 76.5) | proceeds = `round(capital * condition/100)`; cash debit / equipment credit; asset removed; no caller price | source-verified |
| Resale NAV parity | sale proceeds equal the residual NAV formula → no gain/loss on sale | consistent | source-verified |
| Resale side effects | generator sale rebuilds `extendedSystems.power` from remaining sources; other assets remove `automationAssets` when the last is sold | no stale power state | source-verified |
| Year-boundary persistence | `clock.ts#advancePhase` rolls `day 365` → `yearIndex + 1, day 1`; assets, rules, condition remain in state; `chargeAutomationAnnualMaintenance` restamps per year | condition/service due/rule binding persist across seasons in one continuous run | source-verified |
| Invariants across boundary | `state/invariants-extra.ts#assertLeverageState`; `state/invariants-advanced-systems.ts#assertAutomation`; `runTick` invariants | checked every Night close | source-verified |
| Second-season new run | a brand-new run is built from the opening scenario (fresh, no automation assets) | persistence is within-run, not cross-run | source-verified |

## Trace

- **Public tools:** `buy_automation`, `sell_automation`, `service_automation`, `get_automation_status`.
- **Engine mutation:** `buyAutomationAsset`, `chargeAutomationAnnualMaintenance`, `serviceAutomationAsset`, `sellAutomationAsset`.
- **Persisted state:** `extendedSystems.automationAssets`, `programsState.funds.automation_asset_seq`, `ledger`, `finance.cashCents`.
- **Ledger/NAV settlement:** `postLedgerEntry` → `accountBalanceCents`; `computeNav` → `automationCapitalCents`.
- **Exact symbols:** `automationCapitalCents`, `computeNav`, `FORCED_LIQUIDATION_HAIRCUTS`, `sellAutomationAsset`, `chargeAutomationAnnualMaintenance`, `advancePhase`.
- **Evidence class:** source-verified.

