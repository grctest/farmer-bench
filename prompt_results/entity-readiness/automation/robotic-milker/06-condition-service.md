# 6. Condition decay and service

## Scope

`useAutomationAsset` decrements condition by 1 per executed night and returns
undefined when worn out; `serviceAutomationAsset` restores to 100 at 900,000¢
(verify the real pricing); `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives an
alert; a worn-out asset stops executing until serviced.

## Stage verdict

**Pass (source-verified).** Wear, service, the 10% alert threshold and the
worn-out stop are all live and wired to observation. Note the service price is
pro-rata: 900,000¢ is the cost at condition 0, not a flat fee.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| Wear by 1 per executed night | `automation-assets.ts#useAutomationAsset` | source-verified | Pass |
| Worn-out returns undefined | same (`conditionPct <= 0` → `undefined`) | source-verified | Pass |
| Service restores to 100 | `automation-assets.ts#serviceAutomationAsset` | source-verified | Pass |
| Service cost formula | `automation-profiles.ts#automationRepairCostCents` | source-verified | Pass — `round(annualMaintenance × (100−condition)/100)`; 900,000¢ at condition 0 |
| `NO_REPAIR_NEEDED` at 100 | `serviceAutomationAsset` | source-verified | Pass |
| Service due threshold 10 | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | source-verified | Pass |
| Alert output | `automationAssetConditionAlerts` + observation tail + status | source-verified | Pass |
| Worn asset stops executing | `assetsForRuleKind` condition filter + `assetForRule` | source-verified | Pass |
| Wear once per asset per night | `wornAssets` in `runNightAutomations` | source-verified | Pass |

## Full trace

- **Public tool/action**: `service_automation` in
  `src/farmbench/tools/registry/operations.ts` (order 77, domain `operations`,
  phase `M/A/E`); `buy_automation` installs at 100.
- **Exact schema**: `service_automation` fallback keys `action`, `assetId`.
- **Registration / availability predicate**: phase `M/A/E`; any installed asset
  id is accepted, then engine-validated.
- **Handler**: reads `assetId`; optional `annualMaintenanceCents` reported; calls
  `serviceAutomationAsset(state, assetId, state.clock)`; maps
  `NO_REPAIR_NEEDED` to `PRECONDITION_FAILED`.
- **Engine mutation**:
  - `useAutomationAsset(state, assetId)` finds the asset; returns `undefined` if
    absent or `conditionPct <= 0`; otherwise rewrites it with
    `conditionPct - 1`.
  - `executeAutomationAsset` calls `useAutomationAsset` only when `didWork` is
    true (state changed or a real-work note), and `runNightAutomations` guards
    with `wornAssets` so multiple rules cannot double-wear one asset.
  - `serviceAutomationAsset` prices the restored condition through
    `automationRepairCostCents(profile, condition)`, checks cash, posts one
    `equipment`/`cash` ledger entry (if cost > 0) and sets `conditionPct: 100`.
  - `automationServiceObservation` computes `serviceDue`, `wornOut`,
    `serviceCostCents`, `enablingTool: 'service_automation'` and
    `serviceDueDay = day + max(0, condition - 10)`.
- **Scheduler / Night caller**: `runNightAutomations` wears the asset at the
  end of a real effect; the service alert is generated on every observation
  read.
- **Persisted state / invariants**: `extendedSystems.automationAssets.assets[].conditionPct`
  (0–100, validated by `assertLeverageState`); `service_automation` posts once
  per call.
- **Observation / alert**: `automationAssetConditionAlerts` emits
  `AUTOMATION_SERVICE_DUE` at ≤ 10 and `AUTOMATION_ASSET_WORN_OUT` at 0, both
  with `enablingTool: 'service_automation'`. Both are merged into
  `buildObservationTail` and returned by `get_automation_status`.
- **Ledger / NAV settlement**: service debits `equipment` and credits `cash` by
  the pro-rata repair cost. NAV reads the updated condition-scaled capital
  (`scoring.ts#automationCapitalCents`), so a service restores the asset's NAV
  basis by the amount spent (less the maintenance expense treatment). No
  double count.
- **Exact source symbols**:
  `src/farmbench/engine/automation-assets.ts#useAutomationAsset`,
  `#serviceAutomationAsset`, `#AUTOMATION_SERVICE_DUE_CONDITION_PCT`,
  `#automationServiceObservation`, `#automationAssetConditionAlerts`,
  `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents`.
- **Evidence class**: `source-verified`.

## Findings

- **F-07 (Low)**: `chargeAutomationLabourNight` charges the profile's
  `labourHoursStillRequiredPerDay` for every installed asset regardless of
  condition or power, so a worn-out or unpowered robotic milker keeps billing
  1.5 h/day of hand labour while producing no effect.

## Regression scenarios

- Positive: an asset at condition 11 that executes a Night becomes 10, triggers
  `AUTOMATION_SERVICE_DUE`, and `service_automation` sets it to 100 for
  810,000¢ (900,000 × 90/100). At condition 0 the same call costs 900,000¢.
- Negative: an asset at 100 refuses service with `PRECONDITION_FAILED` and
  `reason: 'NO_REPAIR_NEEDED'` and changes no ledger; an asset at condition 0
  is excluded by `assetsForRuleKind`, emits a worn-out advisory, and does not
  execute until serviced.
