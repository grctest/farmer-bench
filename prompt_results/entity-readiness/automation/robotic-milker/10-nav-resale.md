# 10. NAV, resale and repeatability

## Scope

Capital and maintenance appear once in NAV and cash, are not double-counted
with structure or power buckets, and a second season shows persisted condition,
service due and rule binding.

## Stage verdict

**Pass (source-verified).** The asset has one NAV bucket, one ledger entry per
purchase and one maintenance charge per year; resale removes the asset and
credits cash; the state survives across the year boundary.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Condition-scaled capital in NAV | `scoring.ts#automationCapitalCents` | source-verified | Pass (`capital × condition / 100`) |
| One bucket in NAV total | `scoring.ts#computeDetailedNav` / `computeNav` | source-verified | Pass (listed once as `automationAssets`) |
| Not in structures/power | separate buckets; `structures`/`power` do not include automation | source-verified | Pass |
| Power continuity overlay | `scoring.ts#environmentalQualityBreakdown` | source-verified | Pass (opt-in signed write-down, not a second asset) |
| Maintenance once per year | `automation-assets.ts#chargeAutomationAnnualMaintenance` | source-verified | Pass (per-asset year stamp, pro-rated install year) |
| Purchase cash once | `buyAutomationAsset` ledger | source-verified | Pass |
| Resale tool + pricing | `operations.ts#sell_automation`, `automation-assets.ts#sellAutomationAsset` | source-verified | Pass (`capital × condition / 100`) |
| Resale removes asset | `sellAutomationAsset` | source-verified | Pass (and rebuilds power for generators) |
| Exchange advertises resale | `AUTOMATION_EXCHANGE_CAPABILITIES` | source-verified | Pass (`true`); no reassignment |
| Second season persists condition/rule | persisted state | source-verified | Pass (static) |

## Full trace

- **Public tool/action**: `sell_automation` (order 76.5, domain `operations`,
  phase `M/A/E`); `get_nav_breakdown` reads NAV.
- **Exact schema**: `sell_automation` declares `assetId` via
  `schemaWithExtraArgs`; handler reads `assetId`/`asset_id`.
- **Registration / availability predicate**: any installed asset id; engine
  refuses unknown id. `AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetResale`
  is `true`.
- **Engine mutation / sale**:
  - `sellAutomationAsset` computes proceeds
    `round(capitalCents × condition / 100)`, refuses `PRECONDITION_FAILED` when
    proceeds ≤ 0, posts a balanced `cash` debit / `equipment` credit, removes
    the asset, and (for a generator) rebuilds the power seam from remaining
    sources. The handler bounces no caller price.
  - `buyAutomationAsset` posts the mirrored `equipment` debit / `cash` credit.
  - `chargeAutomationAnnualMaintenance` posts `utilities` debit / `cash` credit
    once per asset-year, with a day-based pro-rate for the install year.
- **Scheduler / Night caller**: maintenance is charged inside
  `runNightAutomations`; the sale is a direct tool action.
- **Persisted state / invariants**: `extendedSystems.automationAssets` and
  `programsState.funds.automation_asset_seq`; `assertLeverageState` validates
  condition and dates; the maintenance stamp `lastMaintenanceYearIndex` bounds
  re-billing.
- **Observation / alert**: `get_automation_status` returns the reduced
  `service` list and new `totalLoadKw`; `get_power_status` reflects generator
  changes.
- **NAV settlement**:
  - `automationCapitalCents` = Σ `profile.capitalCents × condition / 100`.
  - `computeNav` adds `automationAssets` exactly once; `structures` comes from
    structures and `power` only contributes an opt-in availability write-down
    (`powerContinuityCents` = `−automationCapital × (1 − availability)`) in
    `environmentalQuality`.
  - `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6`; `RAW` (holding) factor = 1.
  - At terminal settlement, the automation bucket is included in the forced
    liquidation total once.
- **Second season**: the ledger/cash, asset condition, `lastMaintenanceYearIndex`
  and `state.automation.rules` are persisted in `FarmState`; the invariant hub
  accepts the carry-over; maintenance is re-charged at the next year boundary
  once.
- **Exact source symbols**:
  `src/farmbench/engine/scoring.ts#automationCapitalCents`, `#computeNav`,
  `#computeDetailedNav`, `#FORCED_LIQUIDATION_HAIRCUTS`,
  `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`,
  `#chargeAutomationAnnualMaintenance`,
  `src/farmbench/tools/registry/operations.ts#sell_automation`.
- **Evidence class**: `source-verified`.

## Findings

None open for NAV/resale. The `powerContinuityCents` overlay is a documented
opt-in write-down, not a duplicate asset bucket.

## Regression scenarios

- Positive: buying at 18,000,000¢ moves cash −18,000,000¢ and automation NAV
  +18,000,000¢ (net zero); selling at 50% condition returns 9,000,000¢ cash and
  removes the bucket.
- Negative: a second sale of the same `assetId` returns `UNKNOWN_ID` and posts
  nothing; the year-boundary maintenance post appears once per asset-year even
  if the Night is replayed.
