# 10 — NAV, resale and repeatability

## NAV accounting

- `scoring.ts#automationCapitalCents(state)` = `Σ round(capitalCents * conditionPct / 100)` over `extendedSystems.automationAssets.assets`.
- This value is its own `NavBreakdown.automationAssets` bucket (`apply(sums.automation, 'automation')`), included once in `total` and in the forced-liquidation basis; it is not folded into `structures` or `machinery`.
- The ledger's `equipment` account (debit at purchase) is not a NAV source; NAV reads `sums.cash` from `finance.cashCents` plus the automation bucket. No double count.
- `powerContinuityCents` (opt-in bucket) subtracts `automationCapitalCents * (1 - availability)` when a power seam/bucket is enabled; this is an additive write-down in a different bucket, not a second copy of the value.

## Cash flows (once each)

| Event | Ledger | Idempotency |
|---|---|---|
| Purchase | debit `equipment` / credit `cash` 1,800,000 | single call in `buyAutomationAsset` |
| Service | debit `equipment` / credit `cash` pro-rated | `serviceAutomationAsset` |
| Annual maintenance | debit `utilities` / credit `cash` 120,000 (pro-rated mid-year) | `lastMaintenanceYearIndex` stamp in `chargeAutomationAnnualMaintenance` |
| Residual labour | debit `labor` / credit `cash` 0.25 h/day × 1,800¢ | `automation-labour-upkeep:<year>:<day>` key |
| Sale | debit `cash` / credit `equipment` proceeds | removes the asset |

## Resale

- Tool `sell_automation` (`operations.ts`, phase `M/A/E`) → `automation-assets.ts#sellAutomationAsset`.
- `proceedsCents = round(capitalCents * conditionPct / 100)`; `PRECONDITION_FAILED` at 0 condition.
- Removes the asset from `extendedSystems.automationAssets` and, for a generator, rebuilds remaining power sources; the NAV bucket drops because the asset is gone while cash rises by the same proceeds.
- `AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetResale === true`.

## Second season / year boundary

- `conditionPct`, `installedYearIndex/day`, `lastMaintenanceYearIndex`, and `state.automation.rules` (including `assetId`) persist in `FarmState`.
- `assertLeverageState` and `assertAutomation` validate caps, kind, condition range, install dates, rule kind and rule bounds on every validation pass.
- `chargeAutomationAnnualMaintenance` re-stamps `lastMaintenanceYearIndex` each year and never resets `conditionPct`; wear accumulates until serviced.
- `boundAssetIdsForRules` recomputes binding from persisted rules each Night, so a saved rule keeps executing across seasons.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Single NAV bucket, condition-scaled | `scoring.ts#automationCapitalCents`, `computeNav` | source-verified |
| No structure/machinery double-count | `scoring.ts#NavBreakdown` | source-verified |
| Purchase/maintenance/service/sale post once | `automation-assets.ts` ledger calls, `ledger.ts#postLedgerEntry` | source-verified |
| Resale at condition-scaled residual | `automation-assets.ts#sellAutomationAsset` | source-verified |
| Persistence + invariants | `state/invariants-extra.ts#assertLeverageState`, `invariants-advanced-systems.ts#assertAutomation` | source-verified |

**Stage verdict:** Fully functional (source-verified). Runtime not re-probed.
