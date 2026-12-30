# 10. NAV, resale and repeatability

## Scope

The scraper's capital and maintenance in equipment/cash and NAV, single
counting against other asset buckets, resale, and second-season persistence.

## Source trace

- **Capital ledger:** `buyAutomationAsset` posts one debit to `equipment` and
  one credit to `cash` for 4,000,000¢. The cash balance is recomputed from
  `accountBalanceCents(ledger, 'cash')`, so equity and cash move together.
- **Maintenance ledger:** `chargeAutomationAnnualMaintenance` posts one
  `utilities`/`cash` debit per asset per crop year, guarded by the persisted
  `lastMaintenanceYearIndex` stamp and pro-rated for a mid-year installation.
- **NAV:** `scoring.ts#automationCapitalCents` values every installed asset as
  `round(profile.capitalCents × conditionPct / 100)` and adds it to the
  separate `automationAssets` NAV bucket (`navCore`), which is summed into the
  NAV total exactly once. It is not added into the `structures`, `equipment`
  (ledger) or `power` buckets, so no double count occurs. The forced-liquidation
  breakdown adds the same bucket into its equipment line without adding it
  elsewhere.
- **Resale:** `sellAutomationAsset` (`automation-assets.ts:602`) prices the
  residual as `round(capitalCents × conditionPct / 100)` (no caller price),
  debits `cash` and credits `equipment`, removes the asset, and for a generator
  rebuilds the power seam from remaining sources only. The `sell_automation`
  tool (`operations.ts:831`, phase `M/A/E`, `schemaWithExtraArgs` admitting
  `assetId`) exposes it. `AUTOMATION_EXCHANGE_CAPABILITIES`
  `automationAssetResale: true`, `automationAssetReassignment: false` is the
  read-side contract.
- **Repeatability:** automation assets live in
  `extendedSystems.automationAssets` and rules in `state.automation.rules`;
  neither is cleared at day 365 → year+1 (`clock.ts` only advances
  `yearIndex`). Condition, `installedYearIndex/Day`, `lastMaintenanceYearIndex`
  and rule bindings persist into a second season, as `assertLeverageState`
  checks only that `installedYearIndex <= clock.yearIndex` and
  `lastMaintenanceYearIndex <= clock.yearIndex`.
- **Ledger drift (Low):** `serviceAutomationAsset` debits `equipment` and
  `sellAutomationAsset` credits `equipment` only the condition-scaled proceeds,
  so the ledger equipment account can retain a residual balance after the asset
  is sold. `computeNav` reads state (`automationCapitalCents`) and is correct,
  but the ledger balance sheet can disagree. See AS-L1 in
  [findings-and-fixes.md](findings-and-fixes.md).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Purchase posts one equipment/cash pair | source-verified | `buyAutomationAsset` |
| Annual maintenance posts once per year per asset | source-verified | `chargeAutomationAnnualMaintenance` |
| NAV values scraper at condition-scaled capital in its own bucket | source-verified | `scoring.ts#automationCapitalCents`, `navCore` |
| No double count in equipment/power/structure buckets | source-verified | `navCore` bucket list; `automationAssets` separated |
| Resale is condition-priced and has no caller price | source-verified | `sellAutomationAsset`; `sell_automation` schema |
| Asset and rule state persists across a year boundary | source-verified | state model; no year reset; `invariants-extra.ts#assertLeverageState` |
| Ledger `equipment` can retain a residual after sale | source-verified | `serviceAutomationAsset`/`sellAutomationAsset` ledger entries |

## Judgement

**Technically functional; one Low ledger drift.** Capital, maintenance, NAV,
resale and second-season persistence all resolve to live callers. The asset is
single-counted in NAV; the ledger `equipment` account is not reconciled to NAV
after service/resale (AS-L1).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (Low ledger drift AS-L1)
