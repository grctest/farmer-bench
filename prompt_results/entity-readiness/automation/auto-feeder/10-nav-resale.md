# 10. NAV, resale and repeatability

## Scope

Capital and maintenance counted once in NAV and cash; no double-count with
structure or power buckets; resale through `sell_automation`; persistence into
a second season.

## Source trace

- `automationCapitalCents(state)` in `src/farmbench/engine/scoring.ts` values
  every installed asset as
  `round(profile.capitalCents × clamp(conditionPct, 0, 100) / 100)`. For one
  `auto_feeder` at 100% this is 2,500,000¢. It is the `automation` NAV bucket
  (`navAssetTotalCents` / `assembleNav`) and is distinct from `structures`
  (built structures), `machinery` (fleet) and the optional power-continuity
  overlay.
- The optional `powerContinuityCents` is a negative write-down in
  `environmentalQualityBreakdown` only when `applyPowerAvailabilityBucket` is
  enabled; it is off by default and does not add a second positive valuation of
  the automation asset.
- Purchase: debit `equipment` / credit `cash` 2,500,000; the equipment ledger
  account is not read by `computeNav`, so purchase only reclassifies cash into
  automation NAV (total NAV unchanged at condition 100).
- Maintenance: annual 180,000¢ debit `utilities` / credit `cash` at the first
  Night of the crop year (prorated for a mid-year instal), once per asset per
  year via `lastMaintenanceYearIndex`; labour upkeep debits `labor` / credits
  `cash` once per farm day; repairs debit `equipment` / credit `cash` (AF-L1).
- Resale: `sell_automation` → `sellAutomationAsset` (live in
  `operations.ts`, order 76.5, phase `M/A/E`) computes
  `proceedsCents = round(capitalCents × condition / 100)`, posts cash debit /
  equipment credit, removes the asset, and (for a generator) rebuilds the power
  record from remaining sources. No caller price is accepted.
- A sale at 50% condition returns 1,250,000¢ and removes the asset from the
  automation NAV bucket, so NAV is consistent (cash +1.25 M, automation −1.25 M).
- Second season: `extendedSystems.automationAssets.assets` and
  `state.automation.rules` live in `FarmState` and are not reset by the
  year-boundary clock rollover (`advancePhase` only increments the clock).
  Condition, `lastMaintenanceYearIndex`, `installedYearIndex/Day` and rule
  bindings therefore persist into year 2; a year-2 Night charges the new
  year's maintenance and continues the wear cycle.

## Finding AF-L1 (Low) — ledger vs. NAV drift

`serviceAutomationAsset` debits the capital `equipment` account, and
`sellAutomationAsset` credits only the condition-scaled proceeds. The balance
sheet (`balanceSheetCents`, which sums the ledger accounts) therefore retains
the difference between the original 2.5 M¢ purchase and the sale proceeds (plus
all repairs) as a phantom equipment asset after the automation asset is gone.
`computeNav` is immune because it values from asset state, but the published
balance sheet and the `equipment` book-value cap used by
`tax.ts#postTaxDepreciationNight` are affected.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Automation NAV = profile capital × condition /100 | source-verified | `scoring.ts#automationCapitalCents`, `#collectRawSums`, `#assembleNav` |
| Not double-counted with structures or power | source-verified | `scoring.ts` bucket assembly; `environmentalQualityBreakdown` |
| Purchase posts equipment/cash once | source-verified | `automation-assets.ts#buyAutomationAsset` |
| Maintenance posts once per crop year | source-verified | `automation-assets.ts#chargeAutomationAnnualMaintenance` |
| Resale removes the asset and posts condition-scaled proceeds | source-verified | `automation-assets.ts#sellAutomationAsset`; `operations.ts` `sell_automation` |
| State persists across the 365-day year boundary | source-verified | `clock.ts#advancePhase`; `FarmState` persistence |
| Ledger equipment account drifts from automation NAV (AF-L1) | source-verified | `serviceAutomationAsset` / `sellAutomationAsset` postings; `ledger.ts#balanceSheetCents` |

## Judgement

**Pass for scoring and resale; Low ledger accounting drift (AF-L1).** NAV
counts the asset once, the resale path is live and condition-scaled, and a
second season sees the same asset/rule state.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional; Low ledger drift (AF-L1)

**Post-remediation (2026-12-30):** AF-L1 implemented — repairs debit `repairs`
and a sale credits the full `equipment` acquisition basis, booking the
condition shortfall to `equipment_disposal_loss`. Verified by
`tests/unit/engine/auto-feeder-readiness.test.ts`.
