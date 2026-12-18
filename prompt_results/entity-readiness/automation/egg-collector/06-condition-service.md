# Stage 6: Condition decay and service

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `service_automation` (operations order 77, phase `M/A/E`, `assetId` in schema) and `get_automation_status` publish the condition/service path. |
| Reachable | PASS | No availability predicate; any installed asset id is accepted and validated in the engine. |
| Executed | PASS | `serviceAutomationAsset` restores condition to 100 and posts the pro-rated cost once; `useAutomationAsset` wears one point per executed asset-Night. |
| Effective | PARTIAL | Wear, the worn-out stop and the repair all work, but the repair is priced on the maintenance basis while NAV/resale are priced on the capital basis, and the same `annualMaintenanceCents` funds both the annual bill and the repair. |
| Observable and recoverable | PASS | `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alerts with `enablingTool: service_automation`; status `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`. |
| Settled and durable | PASS | `conditionPct` and `lastMaintenanceYearIndex` persist; condition bounded by `assertLeverageState`; cash reconciled through the ledger. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `service_automation` - `operations.ts` order 77; generated schema includes `assetId` (fallback table) and shared keys. Read: `get_automation_status` order 78. |
| Registration/availability | Single `operationsToolEntries` entry; provider-visible; phase `M/A/E`. |
| Handler | `service_automation` invoke reads `assetId`, the asset and its profile for the response, then calls `serviceAutomationAsset`; maps `NO_REPAIR_NEEDED` to `PRECONDITION_FAILED` with `reason`, `conditionPct`, `annualMaintenanceCents`. |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset`: `UNKNOWN_ID` / `NO_REPAIR_NEEDED` / `INSUFFICIENT_FUNDS` guards; `automationRepairCostCents(profile, condition)`; `postLedgerEntry` equipment debit / cash credit; sets `conditionPct: 100`. Wear: `#useAutomationAsset` (`conditionPct - 1`, undefined at `<= 0`). |
| Scheduler/Night caller | Wear is applied by `automation.ts#executeAutomationAsset` once per asset per Night; the annual bill by `#chargeAutomationAnnualMaintenance`; the residual-labour charge by `#chargeAutomationLabourNight`. |
| Persisted state/invariants | `AutomationAssetState.conditionPct` 0..100 and `lastMaintenanceYearIndex`; `assertLeverageState` bounds condition but does not validate the maintenance stamp. |
| Observation | `automationServiceObservation` (`serviceDue` at `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10`, `wornOut`, `serviceCostCents`, `serviceDueDay = day + max(0, condition - 10)`), `automationAssetConditionAlerts`, `projectAutomationView`, `get_automation_status.service/conditionAlerts`. |
| Ledger/NAV settlement | Service: `equipment` debit / `cash` credit for the repair; NAV rises by `capital × points / 100`. Annual bill: `utilities` debit / `cash` credit 200,000c once per asset-year. Labour: `custom_work` debit / `cash` credit 900c per Night (0.5 h × 1,800c/h). |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#useAutomationAsset`, `#serviceAutomationAsset`, `#chargeAutomationAnnualMaintenance`, `#AUTOMATION_SERVICE_DUE_CONDITION_PCT`; `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- Wear is one point per executed Night however many rules use the asset (`wornAssets` set in `runNightAutomations`), and an asset that does no work (`didWork === false`) keeps its condition. A worn-out asset is excluded by `assetsForRuleKind` and stops executing until serviced.
- `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives the alert; a worn-out asset at 0 is both `serviceDue` and `wornOut`, and the alert text names `service_automation` and the pro-rated price.
- At 200 head the collector executes every Night, so condition falls 365 points/year. Restoring each point costs `200,000 / 100 = 2,000c`, i.e. 730,000c/yr of repair on top of the 200,000c annual bill (EC-F2).
- One worn point also removes `3,200,000 / 100 = 32,000c` of automation NAV and resale value, sixteen times the 2,000c repair price (EC-F1). Neglect is therefore heavily punished while repair is cheap; the two price bases disagree.
- `serviceDueDay` is exact only under the assumption of one executed Night per day; a collector whose flock is empty or whose power is out ages slower and the deadline is conservative, never late.

## Findings

- [EC-F1 (Medium)](findings-and-fixes.md#ec-f1).
- [EC-F2 (Medium)](findings-and-fixes.md#ec-f2).
- [EC-F5 (Low)](findings-and-fixes.md#ec-f5).

Back to the [pack index](README.md).
