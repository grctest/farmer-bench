# Stage 10: NAV, resale and repeatability

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_automation` (operations order 76.5, phase `M/A/E`) is registered and `AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetResale = true` is published by `get_automation_status`. |
| Reachable | PASS | No availability predicate; `assetId` is declared. |
| Executed | PASS | `sellAutomationAsset` removes the asset, posts cash/equipment and clears generator power when the sold asset installed it. |
| Effective | PARTIAL | Capital is counted once in the automation NAV bucket, but the repair cost basis disagrees with that NAV/resale basis (EC-F1), and the same maintenance constant funds the annual charge (EC-F2). |
| Observable and recoverable | PASS | Proceeds, condition, capital and kind are returned; `UNKNOWN_ID`/`PRECONDITION_FAILED` are specific; the asset disappears from status. |
| Settled and durable | PASS | Cash reconciled through the ledger; second-season state keeps condition, maintenance stamp and rule binding. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `sell_automation` - `operations.ts` order 76.5 with `schemaWithExtraArgs('sell_automation', 'operations', { assetId })`; resale capability read from `get_automation_status.exchange`. |
| Registration/availability | Single entry in `operationsToolEntries`; provider-visible; phase `M/A/E`. |
| Handler | `sell_automation` invoke resolves `assetId` (`assetId`/`asset_id`), reads the asset/profile for the response, calls `sellAutomationAsset`. |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`: `UNKNOWN_ID`; `proceedsCents = round(capitalCents × condition / 100)` with `PRECONDITION_FAILED` at zero; `postLedgerEntry` cash debit / equipment credit; removes the asset (and the collection when empty); for `generator_auto_transfer` zeroes `generatorKw`, `generatorFuelL`, `autoTransfer`; applies the power-availability bucket. |
| Scheduler/Night caller | None needed; the removed asset drops out of `runNightAutomations`, `installedAutomationLoadKw` and the annual charge. |
| Persisted state/invariants | `automationAssets` shrinks; `assertLeverageState` still validates; the id high-water in `programsState.funds` prevents id reuse. |
| Observation | `get_automation_status` assets/load/service; `projectAutomationView`. |
| Ledger/NAV settlement | Cash +`capital × condition`, equipment credit of the same amount; NAV `automation` bucket falls by the same `capital × condition` (holding), so holding profit is unchanged apart from the cash/asset mix; forced basis gains because automation carries the 0.6 haircut and cash does not. |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `#AUTOMATION_EXCHANGE_CAPABILITIES`; `src/farmbench/engine/scoring.ts#automationCapitalCents`, `#FORCED_LIQUIDATION_HAIRCUTS`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- **Counted once.** The collector's capital enters NAV only through `automationCapitalCents` -> `sums.automation` -> `automationAssets` in `assembleNav`. The equipment ledger account is not a NAV input (NAV reads `finance.cashCents`, not the equipment balance), and no structure or machinery bucket reads `automationAssets`. The `powerContinuityCents` bucket is a separate signed write-down computed from the same capital during an outage (`-automationCapital × (1 - availability)`), not a second positive value; it is neutral with the grid up and off by default.
- **Maintenance once in cash.** `chargeAutomationAnnualMaintenance` posts 200,000c once per asset-year behind `lastMaintenanceYearIndex`; the repair posts separately for condition restored. Both are real cash movements, but they draw on the same published constant (EC-F2).
- **Resale at full condition is cash-neutral**: buy 3,200,000c, sell at 100% for 3,200,000c. At 99% the asset is worth 3,168,000c while the repair to 100% costs 2,000c (EC-F1).
- **Second season.** The asset record (condition, `lastMaintenanceYearIndex`, install date), the rule array and the id high-water are ordinary persisted state; a run that continues past day 365 into `yearIndex: 1` keeps all three, and the day-1 maintenance charge re-arms for the new year. No runtime run was executed to prove persistence across the boundary; this is read from the state model and `advancePhase`.

## Findings

- [EC-F1 (Medium)](findings-and-fixes.md#ec-f1).
- [EC-F2 (Medium)](findings-and-fixes.md#ec-f2).

Back to the [pack index](README.md).
