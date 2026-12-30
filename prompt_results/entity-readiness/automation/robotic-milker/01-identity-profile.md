# 1. Identity and profile

## Scope

`robotic_milker` (Robotic milker): 18,000,000¢ capital, 900,000¢/yr maintenance,
6 kW, 4 h/day saved, 1.5 h/day still required, 40-head minimum, rule kind
`set_milking`; `MAX_AUTOMATION_ASSETS = 20`; scale from persisted state; status
exposure of condition, service due and load.

## Stage verdict

**Pass (source-verified).** The profile row, the 20-asset cap, the head-based
scale read and the status-only exposure are all present and profile-derived.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Asset kind list contains `robotic_milker` | `automation-profiles.ts#AUTOMATION_ASSET_KINDS` | source-verified | Pass |
| Numbers match the prompt | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker` | source-verified | Pass (18,000,000 / 900,000 / 6 / 4 / 1.5 / 40 / `head` / `dairy_cow` / `set_milking`) |
| Cap is 20 | `automation-assets.ts#MAX_AUTOMATION_ASSETS` | source-verified | Pass (also enforced in `invariants-extra.ts#assertLeverageState`) |
| Scale counts persisted state | `automation-assets.ts#scaleFor`, `#scaleForAsset` | source-verified | Pass |
| Status exposes condition/service/load | `operations.ts#get_automation_status` | source-verified | Pass |
| No caller-supplied economics | handler has no cost/scale args | source-verified | Pass |

## Full trace

- **Public tool/action**: `buy_automation` (buy), `service_automation` (service),
  `sell_automation` (resale), `get_automation_status` (read), `set_automation`
  (rule bind), `get_power_status` and `report_grid_outage` (power). Registered in
  `src/farmbench/tools/registry/operations.ts` orders 76, 76.5, 77, 78, 59.5,
  1051 and 1002.
- **Exact schema**: generated closed schemas from
  `src/farmbench/tools/input-schema-fallbacks.json` for the tools without
  hand-written schemas. `buy_automation` admits `action`, `assetKind`, `kind`,
  `linkedId`; `service_automation` admits `assetId`; `set_automation` admits the
  rule fields plus `assetId` (`input-schema-fallbacks.ts` extra at line 295);
  `sell_automation` declares `assetId` through `schemaWithExtraArgs`;
  `get_automation_status` admits `action`.
- **Registration / availability predicate**: `operations` domain; `buy_automation`
  and `service_automation` phase `M/A/E`; `get_automation_status`,
  `get_power_status` and `report_grid_outage` phase `*`. `availableToolsForState`
  filters by phase and agent admission only — there is no hidden prerequisite.
- **Handler**: `operations.ts` entries read only the declared keys and call the
  engine helpers. The handler never accepts a price, scale, kW or condition from
  the caller.
- **Engine source**: `automation-profiles.ts#AUTOMATION_ASSET_PROFILES.robotic_milker`
  is the single authority; `AUTOMATION_POWER_KW` is derived from it.
- **Engine mutation**: none on read; purchase/service/sell mutate as traced in
  stages 2, 6 and 10.
- **Scheduler / Night caller**: `runNightAutomations` reads the same profile
  (`hoursStillRequiredPerDay`, `ruleKind`) through `automationLabourHoursForState`
  and `AUTOMATION_ASSET_PROFILES`.
- **Persisted state / invariants**: `AutomationAssetState` lives on
  `extendedSystems.automationAssets.assets`; `assertLeverageState` checks the
  20-asset cap, condition bounds, install date and maintenance year.
- **Observation / alert**: `get_automation_status` publishes `conditionPct`,
  `serviceDue`, `enablingTool`, `totalLoadKw`, `backupCapacityKw`,
  `loadWithinBackup`, `backupCoversLoad`, `labour`, `service`,
  `conditionAlerts` and `profiles`.
- **Ledger / NAV settlement**: purchase posts `equipment`/`cash`; NAV values
  condition-scaled capital in `automationAssets` (stage 10).
- **Exact source symbols**: `automation-profiles.ts#AUTOMATION_ASSET_KINDS`,
  `#AUTOMATION_ASSET_PROFILES`, `automation-assets.ts#MAX_AUTOMATION_ASSETS`,
  `#scaleFor`, `#scaleForAsset`, `operations.ts#get_automation_status`.
- **Evidence class**: `source-verified`.

## Findings

None. The profile matches the prompt exactly, and no caller value can change
the cost, scale or load.

## Regression scenarios

- Positive: a 40-head `dairy_cow` herd buys a `robotic_milker`; status reports
  `conditionPct: 100`, `powerKw: 6`, `serviceDue: false`, `totalLoadKw: 6`.
- Negative: a 39-head `dairy_cow` herd (or a 100-head beef herd) is refused with
  `SCALE_NOT_MET`; the response includes the profile `minScale: 40`,
  `currentScale` and `scaleBasis: 'head'`.
