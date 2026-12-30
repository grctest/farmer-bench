# Stage 10 — NAV, resale and repeatability

## What was checked

- **NAV.** `automationCapitalCents` (`scoring.ts:376`) sums
  `round(profile.capitalCents × condition / 100)` over installed assets — the
  camera is worth 400,000¢ at 100 and 0¢ at 0. It is a distinct
  `automation` bucket in `computeDetailedNav` (`scoring.ts:915, 957`),
  assembled at `:1010` and included in both bases (`NAV_BUCKET_BASES`
  `automation: 'basis'`, `NAV_BUCKET_PRODUCERS` maps it to
  `extendedSystems.automationAssets.assets`).
- **Not double-counted.** The `equipment` ledger account is not read by
  `computeDetailedNav` (only `receivables`, `prepaid_expenses`,
  `prepaid_taxes`, `accounts_payable`, `taxes_payable` are read from the
  ledger); machinery is derived from `state.machinery.machines`; structures
  from `state.structures`; the power seam contributes only through the opt-in
  `powerContinuityCents` bucket (which deducts automation capital when
  `availabilityFactor < 1`), not as a second asset count.
- **Forced liquidation.** `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6`
  (`scoring.ts:1177`); `terminalSettlementPayout` recovers automation into the
  `equipment` recovery pool (`scoring.ts:1847`). Purchasing at 100% therefore
  costs 160,000¢ of forced-liquidation NAV immediately (400,000 × 0.4).
- **Resale.** `sell_automation` (`operations.ts:831`) → `sellAutomationAsset`
  (`automation-assets.ts:602`): proceeds = `round(capitalCents × condition /
  100)`; posts `cash` debit / `equipment` credit; removes the asset; for a
  generator it rebuilds the power seam from remaining sources (not applicable
  to the camera); no caller price is accepted.
- **Maintenance / cash.** Annual maintenance debits `utilities`/`cash`
  (`chargeAutomationAnnualMaintenance`), service debits `equipment`/`cash`
  (`serviceAutomationAsset`), purchase debits `equipment`/`credit` cash.
- **Repeatability across the year boundary.** The asset record keeps
  `installedYearIndex`, `installedDay`, `conditionPct`,
  `lastMaintenanceYearIndex`; `assertLeverageState` validates them against the
  current clock; `assertAutomation` validates the rule list. All of this is in
  `extendedSystems` / `automation`, which are serialised with the state, so
  condition, service due and rule binding persist into a second season.
  `programsState.funds.automation_asset_seq` prevents id reuse.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `sell_automation` (`operations.ts:831`), `get_automation_status`, `get_nav_breakdown` |
| Provider schema | `sell_automation` has a hand-written schema with `assetId` (+ `schemaWithExtraArgs`) |
| Availability | phase `M/A/E`, no predicate |
| Handler | `operations.ts:831` → `sellAutomationAsset` |
| Engine mutation | remove asset, ledger cash/equipment, power rebuild for generators |
| Scheduler / Night caller | annual maintenance at Night; NAV computed in the scoring system |
| Persisted state | `automationAssets`, `ledger`, `finance.cashCents`, `programsState.funds.automation_asset_seq` |
| Invariants | `assertLeverageState` (cap, condition, dates), ledger invariants |
| Observation / alert | `get_automation_status` shows the remaining assets |
| Ledger / NAV | `automation` bucket; forced haircut 0.6; equipment is not double-read |
| Exact source symbol | `automationCapitalCents`, `FORCED_LIQUIDATION_HAIRCUTS`, `sellAutomationAsset`, `terminalSettlementPayout` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| NAV values the camera at capital × condition | `scoring.ts:376-388` | source-verified |
| Bucket is single-counted | `scoring.ts:915-1010`, `:150`, `:210` | source-verified |
| Forced-liquidation haircut 0.6 | `scoring.ts:1177` | source-verified |
| Resale proceeds and ledger movement | `automation-assets.ts:602-698` | source-verified |
| No caller price on resale | `operations.ts:831-881` | source-verified |
| State persists across tick/year boundary | `invariants-extra.ts:393-420`, `invariants-advanced-systems.ts:167` | source-verified |

## Finding

- **SC-M5 (Low)**: resale credits `equipment` only by the condition-scaled
  proceeds, leaving the un-depreciated cost stranded in the ledger account
  when sold below 100% condition (no `losses` posting). NAV is unaffected
  because it reads the asset record, but the ledger does not reconcile.

## Outcome

**Fully functional** in source with the Low ledger finding SC-M5.

