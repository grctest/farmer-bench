# Stage 9: Observation and alerts

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

Declared replay context (not executed): seed `auto-scraper-audit-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One `get_automation_status` entry plus `get_power_status`; the observation tail carries the condition and reserve alerts. |
| Reachable | PASS | Status is phase `*`; the observation is built every round. |
| Executed | PASS | All producers are pure readers of persisted state. |
| Effective | PARTIAL | Condition, service due, load and rule data are published, but last execution is missing from the status tool and per-asset `lastRun` never matches a rule-driven execution (AS-F08); an unbound asset has no `set_automation` hint (AS-F16). |
| Observable and recoverable | PARTIAL | The service alerts name `service_automation`; the worn-out fallback map still names `buy_automation` (AS-F12). |
| Settled and durable | PASS | Alerts are derived from persisted condition and power state each round. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed. |

## Trace

| Field | Value |
|---|---|
| Public tools | `get_automation_status` (`operations.ts` 875-929); `get_power_status` (973-1045). |
| Alerts | `automation-assets.ts#automationAssetConditionAlerts` (766-793) via `observe-views.ts` 5080-5083; `power-system.ts#lowGeneratorReserveAlert` (805-828) via `observe-views.ts` 5035 and 5084-5086; `manureAlerts` for storage. |
| Observation views | `observe-views.ts#projectAutomationView` (2706-2776): rules (capped at `MAX_AUTOMATION_RULE_ROWS` 50), asset rows with condition/service/power/rule binding/last run, load, backup capacity, labour, last Night log. |
| Enabling-tool resolution | `observe-alerts.ts#noticeEnablingTool` (4562-4581) prefers the alert's own `enablingTool`, then `NOTICE_TOOL_BY_CODE` (4406-4532), then a sales-specific resolver. |
| Evidence class | source-verified. |

## The "test-only callers" question - refuted

The brief asks to confirm or refute that `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` have test-only callers. From current source they all have live callers:

- `automationServiceObservation` -> `automationAssetConditionAlerts` (771), `get_automation_status` (`operations.ts` 917), `projectAutomationView` (`observe-views.ts` 2707).
- `automationAssetConditionAlerts` -> `get_automation_status.conditionAlerts` (`operations.ts` 918) and the observation fan-in (`observe-views.ts` 5080-5083).
- `lowGeneratorReserveAlert` -> `get_power_status.lowReserveAlert` (`operations.ts` 1017) and the observation fan-in (`observe-views.ts` 5035, 5084-5086).

None is test-only. This part of the brief's suspicion does not hold in current source.

## Entity-specific checks

- `get_automation_status` publishes condition, service due, enabling tool, service quote, deadline, load, backup capacity, labour, profiles, exchange and security. It does **not** publish `lastAutomationNight`; only `get_power_status` and the desk do (AS-F08).
- The condition alerts carry `enablingTool: 'service_automation'` for both the worn-out and service-due cases (automation-assets.ts 773-792) - the earlier A-F2 issue is fixed on this path.
- The code-only fallback `NOTICE_TOOL_BY_CODE.AUTOMATION_ASSET_WORN_OUT` is still `buy_automation` (`observe-alerts.ts` 4417) and `lat.md/providers.md` line 98 documents that mapping. Because object alerts carry their own `enablingTool`, the fallback is not reached for these alerts today; it is a latent misdirection for any future code-only notice (AS-F12).
- An unbound-but-healthy asset is shown with `ruleBound: false` and `enablingTool: null`; no alert tells the agent to call `set_automation` (AS-F16).
- `projectAutomationView.lastRun` searches for `ruleId === 'asset:<id>'` (2751-2754), but the non-irrigation rule path logs `ruleId: rule.id` (`automation.ts` 797-802), so the scraper's successful execution is invisible in that card (AS-F08). The `asset:` form is only written by the unbound/bound asset loop, which skips assets the rule loop already executed.

## Findings

- [AS-F08](findings-and-fixes.md#as-f08-medium-per-asset-lastrun-never-shows-a-rule-driven-execution)
- [AS-F12](findings-and-fixes.md#as-f12-low-worn-out-fallback-map-and-doc-still-name-buy_automation)
- [AS-F16](findings-and-fixes.md#as-f16-low-unbound-assets-have-no-set_automation-hint)

Back to the [pack index](README.md).
