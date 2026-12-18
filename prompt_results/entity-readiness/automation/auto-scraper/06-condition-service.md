# Stage 6: Condition decay and service

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `service_automation` registered once (order 77, `M/A/E`); condition and service alerts are on `get_automation_status` and the observation tail. |
| Reachable | PASS | No predicate or prerequisite; any installed asset id can be serviced. |
| Executed | PASS | Handler validates the asset and calls `serviceAutomationAsset`. |
| Effective | PASS | Wear -1 per executed Night; worn-out assets stop executing; service restores 100 at a pro-rated price. |
| Observable and recoverable | PASS | `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alerts at `<= 10%`, each naming `service_automation`; `get_automation_status` publishes `serviceDueDay` and `serviceCostCents`. |
| Settled and durable | PASS | Condition persists on the asset; service posts one equipment/cash entry and re-derives cash from the ledger. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tool / action | `service_automation` (`operations.ts` 817-874). Exported schema (artifact `operations-7.json`) declares `assetId`. |
| Registration / availability | Order 77, phase `M/A/E`, no predicate. |
| Handler | Reads `assetId`, calls the engine, maps `NO_REPAIR_NEEDED` to `PRECONDITION_FAILED` with the current condition and annual fee. |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (499-549): unknown id -> `UNKNOWN_ID`; condition >= 100 -> `NO_REPAIR_NEEDED`; cost = `automationRepairCostCents(profile, condition)` (170-180); cash gate -> `INSUFFICIENT_FUNDS`; posts `equipment` debit / `cash` credit; sets condition 100. |
| Wear | `automation-assets.ts#useAutomationAsset` (247-270): returns `undefined` at condition <= 0, otherwise -1 point, called once per executed asset per Night (`automation.ts` 257-260). |
| Stop gate | `assetForRule`/`assetsForRuleKind` filter `conditionPct > 0` (334-338, 351), so a worn asset cannot execute or be bound. |
| Published threshold | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (622). |
| Alert producer / consumers | `#automationAssetConditionAlerts` (766-793); consumed by `get_automation_status.conditionAlerts` (`operations.ts` 918) and the observation fan-in (`observe-views.ts` 5080-5083). |
| Persisted state / invariants | `conditionPct` bounded 0..100 by `invariants-extra.ts#assertLeverageState` (356-366). |
| Ledger / NAV | Service postings hit `equipment`/`cash`; NAV is condition-scaled (`scoring.ts#automationCapitalCents` 349-359). |
| Evidence class | source-verified. |

## Entity-specific checks

- The brief's "restores to 100 at 240,000c" is the endpoint: at condition 0 the cost is the full 240,000c; at 10% it is 216,000c; at 99% it is 2,400c. The cost is always pro-rated from the annual maintenance fee, never a caller value.
- A worn-out asset is not returned by `assetForRule`, so the Night rule reports the advisory path instead of executing (the reason text is wrong for this case - stage 4, AS-F04).
- A serviced asset re-enters `assetsForRuleKind` on the next Night; the recovery is a same-phase tool call because service is allowed in `M/A/E`.
- The alert threshold and the executable floor differ (alert at 10, stops at 0), so the agent gets a warning window before the asset dies.
- Condition only falls on a Night where the asset did real work, so an idle or unpowered asset never wears out. This interacts with AS-F05: an idle asset still returns a labour saving.

## Findings

- None specific to wear/service. See AS-F04 for the advisory text and AS-F15 for the missing recovery hint when cash is short.
- [AS-F15](findings-and-fixes.md#as-f15-low-refusals-omit-actionable-enabling-tools) - a service refusal for cash names no borrowing path.

Back to the [pack index](README.md).
