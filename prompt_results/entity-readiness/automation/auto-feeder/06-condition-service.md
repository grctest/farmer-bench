# Stage 6: Condition decay and service

**Stage verdict: Fully functional** (mechanics) with an economic Medium finding — evidence class **source-verified** (no runtime probe was performed).

Condition wears by one point per executed Night, a worn-out asset stops executing, and `service_automation` restores it to 100 at a pro-rated price. The earlier "condition never decays" finding is resolved. The open issue is that annual maintenance and pro-rated repair are charged from the same profile, so continuous use costs far more than the published 180,000¢/yr.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `service_automation` (order 77, phase M/A/E) and `get_automation_status` expose service, condition and due state. |
| Reachable | PASS | `serviceAutomationAsset` needs an installed id and condition < 100; cash must cover the pro-rated cost. |
| Executed | PASS | `useAutomationAsset` decrements condition by 1; `serviceAutomationAsset` sets it to 100 and posts the repair ledger pair. |
| Effective | PASS | `assetsForRuleKind` filters `conditionPct > 0`, so a worn asset is invisible to `assetForRule` and stops executing until serviced. |
| Observable and recoverable | PASS | `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives `automationServiceObservation`, `automationAssetConditionAlerts` and asset-level `enablingTool: 'service_automation'`; the worn-out alert names the tool (resolved finding). |
| Settled and durable | PASS | Condition is part of persisted asset state and validated 0–100 by `assertLeverageState`; repair debits `equipment`, credits `cash` and recomputes cash from the ledger. |
| Repeatable and economical | PARTIAL | Wear repeats every Night; upkeep economics are negative (below and stage 12). |

## Trace

- `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (247–270): returns `undefined` when no assets or `conditionPct <= 0`; otherwise copies the list and writes `conditionPct - 1`. Called only when `didWork` (`automation.ts` lines 257–260), once per asset per Night (`wornAssets`).
- `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (499–549): `UNKNOWN_ID`; `NO_REPAIR_NEEDED` at clamped 100; price `automationRepairCostCents(profile, condition)`; `INSUFFICIENT_FUNDS` gate; ledger debit `equipment` / credit `cash` only when cost > 0; condition set to 100.
- `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents` (170–180): `round(annualMaintenanceCents × (100 − condition) / 100)`. One wear point is therefore exactly 1,800¢.
- `src/farmbench/engine/automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (622) = 10.
- `#automationServiceObservation` (647–689): per-asset `serviceDue`, `wornOut`, `serviceCostCents`, `enablingTool: 'service_automation'`, optimistic `serviceDueDay = day + max(0, condition − 10)`; aggregate due/worn counts and the cheapest due cost.
- `#automationAssetConditionAlerts` (766–793): `AUTOMATION_ASSET_WORN_OUT` / `AUTOMATION_SERVICE_DUE` with unique dated ids and the resolving tool.
- `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` (435–493): on day 1 only, charges every asset whose `lastMaintenanceYearIndex` differs from the current year, stamps the year and emits `AUTOMATION_MAINTENANCE`. This is a second, separate charge from repair.
- `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (271–314): every Night, charges `hoursStillRequiredPerDay × DIRECT_LABOUR_CENTS_PER_HOUR` (0.5 h × 1,800¢ = 900¢/Night for one feeder) regardless of whether the asset is bound, powered or worn.

## Entity-specific checks from the prompt

- `useAutomationAsset` decrements by 1 per executed Night and returns undefined when worn out: yes.
- `serviceAutomationAsset` restores to 100: yes. The prompt's "at 180,000¢" is only true at condition 0; the price is pro-rated (e.g. 162,000¢ at condition 10, 1,800¢ at condition 99). This is a prompt-premise correction, not a defect.
- `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives an alert: yes.
- Worn-out asset stops executing until serviced: yes, through `assetsForRuleKind`/`assetForRule`.

## Findings

- **AF-M2 (Medium)** — dual upkeep. The profile's `annualMaintenanceCents` is charged annually *and* is the basis of pro-rated repairs. At continuous nightly use (365 wear points) the repair line is 657,000¢/yr on top of 180,000¢ maintenance: 4.65× the published annual figure, before the 328,500¢ labour upkeep. The checked-in `automation-maintenance` test confirms the pro-rated repair is intended, so this is an economic-surface/documentation inconsistency rather than a math error; the readiness question is whether the published profile is an honest operating-cost authority.
- **AF-L8 (Low)** — the annual maintenance and labour upkeep post unconditionally (cash may go negative), unlike repairs which are cash-gated, and no pre-charge alert exists before day 1.

Back to the [pack index](README.md).
