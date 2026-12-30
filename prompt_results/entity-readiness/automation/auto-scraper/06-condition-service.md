# 6. Condition decay and service

## Scope

Wear per working Night, worn-out execution stop, service repair pricing, the
10% service-due threshold and the alert that tells the agent to service.

## Source trace

- **Wear:** `executeAutomationAsset` (`automation.ts`) evaluates the effect,
  appends notes, computes `didWork` (state changed or a non-no-op note) and only
  when `didWork` calls `useAutomationAsset(next, asset.id)`
  (`automation-assets.ts:268`). The per-Night `wornAssets` set ensures one wear
  per asset regardless of how many rules bind it.
- **Decay:** `useAutomationAsset` rejects a missing or already worn
  (`conditionPct <= 0`) asset, otherwise rewrites the asset with
  `conditionPct - 1` and returns the new state. **Worn-out stop:** `assetForRule`
  filters `conditionPct > 0`, and `assetsForRuleKind` does the same, so a
  0%-condition scraper can no longer satisfy a rule; the Night loop records
  `no_execution_seam` and the advisory tells the agent to call
  `service_automation`.
- **Service:** `serviceAutomationAsset` (`automation-assets.ts:549`) refuses an
  unknown id (`UNKNOWN_ID`), an asset already at 100% (`NO_REPAIR_NEEDED`) and
  insufficient cash (`INSUFFICIENT_FUNDS`). Otherwise it posts a balanced
  debit `equipment` / credit `cash` (`automationRepairCostCents`) and sets
  `conditionPct: 100`.
- **Repair price:** `automationRepairCostCents` in
  `automation-profiles.ts` is
  `round(annualMaintenanceCents × (100 − conditionPct) / 100)`. For the scraper
  the 240,000¢ profile is the **full-wear** price (condition 0 → 240,000¢); a
  50% asset costs 120,000¢ and a 90% asset costs 24,000¢. It is pro-rated, not a
  flat 240,000¢ per service call.
- **Service-due threshold:** `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10`
  (`automation-assets.ts:700`). `automationServiceObservation`
  (`automation-assets.ts:725`) marks `serviceDue` at `conditionPct <= 10`,
  computes `serviceCostCents` and an optimistic `serviceDueDay`, and reports
  `lowestConditionPct` and `nextServiceCostCents`. `automationAssetConditionAlerts`
  (`automation-assets.ts:844`) emits `AUTOMATION_ASSET_WORN_OUT` at 0% and
  `AUTOMATION_SERVICE_DUE` at 1–10%; **both** name `enablingTool:
  service_automation`. The notice map `NOTICE_TOOL_BY_CODE`
  (`observe-alerts.ts`) also maps both codes to `service_automation`, so the
  earlier "buy a replacement" alert defect (A-F2) is resolved.
- **Observation:** `buildObservation` consumes
  `automationServiceObservation` in `projectInfrastructureView` (via
  `projectAutomationView`) and `automationAssetConditionAlerts` in the alert
  fan-in (`observe-views.ts:7643`).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| One condition point per executed Night, once per asset | source-verified | `executeAutomationAsset`; `useAutomationAsset` |
| Worn-out asset is excluded by `assetForRule`/`assetsForRuleKind` | source-verified | `automation-assets.ts#assetForRule`, `#assetsForRuleKind` |
| Service restores to 100 and charges pro-rated cost | source-verified | `automation-assets.ts#serviceAutomationAsset`, `automationRepairCostCents` |
| Full-wear cost equals the 240,000¢ annual-maintenance basis | source-verified | `automationRepairCostCents(profile, 0)` |
| Service-due threshold is 10% | source-verified | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` |
| Both condition alerts name `service_automation` | source-verified | `automationAssetConditionAlerts`; `NOTICE_TOOL_BY_CODE` |
| Status and observation surface condition/service | source-verified | `get_automation_status`; `projectAutomationView`; `observe-views.ts` |

## Finding carried in this stage

**AS-M2 (High) — the "annual maintenance" profile is also used as a per-wear
repair fee.** One condition point is lost per working Night, so a scraper that
works every Night loses 100 points in 100 Nights and would pay 240,000¢ for a
full restore; over 365 nights that is ≈876,000¢ of repair on top of the
240,000¢ annual charge (≈1,116,000¢/yr, ≈4.65× the published 240,000¢/yr
service figure). See [findings-and-fixes.md](findings-and-fixes.md) and
[12-profit-repeatability.md](12-profit-repeatability.md).

## Judgement

**Functional mechanically; economically misstated.** Condition decay, the
worn-out stop, service restoration, the 10% alert and the fixed alert tool all
resolve to live source. The published 240,000¢/yr service figure does not match
the wear-cycle billing (AS-M2).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional mechanics / High pricing defect (AS-M2)
