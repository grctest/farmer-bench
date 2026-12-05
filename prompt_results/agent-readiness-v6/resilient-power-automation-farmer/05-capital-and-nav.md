# Stage 5 - Capital and NAV

## Scope

`buy_automation`, `buy_sensor` and `get_nav_breakdown`: equipment/cash postings,
condition-based residual value, sensor residuals, forced-liquidation haircuts, and
no pure-loss or double-count treatment.

## Trace

- **Purchase.** `buyAutomationAsset` (`engine/automation-assets.ts:142-235`) debits
  `equipment` and credits `cash` at the profile capital, then stores the asset with
  `conditionPct: 100`. `buy_sensor` is one info-economy entry
  (`tools/registry/info-economy.ts:262`).
- **Residual NAV.** `automationCapitalCents` (`engine/scoring.ts:221-231`) values
  each asset at `capital * condition / 100`; `sensorCapitalCents` (`:234-240`) sums
  active sensor residuals; both feed `assembleNav` (`:613-614`). Forced-liquidation
  NAV applies the published haircuts (`:983-990`).
- **Sale.** `sellAutomationAsset` (`automation-assets.ts:501-547`) pays
  `capital * condition / 100`, debits cash / credits equipment, and removes the
  asset.
- **Power continuity.** `powerContinuityCents` (`scoring.ts:474-481`) writes down
  automation capital by `1 - availabilityFactor`.
- **Readout.** `get_nav_breakdown` (`tools/registry/observability.ts:1341`).

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buy_automation` | operations entry, `M/A/E` | `buyAutomationAsset` | installs asset, posts capital | none | `automationAssets.assets[]` | `get_automation_status` | equipment/cash; NAV residual | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | source-verified | Exposed pass; Executed pass |
| `sell_automation` | operations entry, `M/A/E` | `sellAutomationAsset` | removes asset, posts proceeds | none | `automationAssets.assets[]` | status tools | cash/equipment; NAV residual removed | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | source-verified | **Effective fail for generator** (PA39-H1) |
| `buy_sensor` | info-economy entry | info-economy handler | installs sensor, posts cost | none | `sensors[]` | `get_sensors` | cash; NAV sensor residual | `src/farmbench/tools/registry/info-economy.ts` (`:262`); `src/farmbench/engine/scoring.ts#sensorCapitalCents` | source-verified | Exposed pass |
| `get_nav_breakdown` | observability entry, readOnly | observability handler | none | none | full state | itself | NAV buckets | `src/farmbench/tools/registry/observability.ts` (`:1341`); `src/farmbench/engine/scoring.ts#assembleNav` | source-verified | Exposed pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - all three are registered; purchase and sale
  post real ledger entries.
- **Effective:** fail for the generator sale. `sellAutomationAsset` removes the
  asset but never clears `power.generatorKw`, `generatorFuelL` or `autoTransfer`
  that `installGenerator` wrote (`power-system.ts:456-500`). At full condition the
  sale returns the full capital, so buy-then-sell is cash-neutral while the farm
  keeps 20 kW of backup power and 200 L of fuel. NAV also drops the automation
  residual while the power capability remains. See PA39-H1.
- **Settled and durable:** pass otherwise - residual is condition-based, forced
  liquidation is separate, and the settled clean-audit credit is neutralised in the
  NAV bucket to avoid double counting (`scoring.ts:489-501`).
- **Repeatable and economical:** not established.
