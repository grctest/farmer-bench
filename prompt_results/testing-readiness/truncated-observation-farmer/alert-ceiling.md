# Alert ceiling

**Docs:** `lat.md/remediation-state.md#Agent observability`, `lat.md/tools.md#Observations`. **Source:** `engine/observe-alerts.ts#alertPriority:2354`, `providers/prompt.ts#selectPromptAlerts:230`, `providers/prompt.ts:491-498,659`. Evidence `S`.

## Intended behaviour

No more than 25 alerts survive; severity (not insertion order) decides which are dropped, and drops are reported.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Flood with alerts | `selectPromptAlerts` sorts by `alertPriority` (high→medium→low) then id, dedupes by id with highest severity winning (`prompt.ts:230-246,391-395`) `S` | guarded |
| Cap at 25 | `MAX_PROMPT_ALERTS = 25`; excess sliced and counted as `alertsDropped` / `criticalAlertsDropped` (`:178,491-498,659`) `S` | guarded |
| Floor truncation | Retains at most 8 critical alerts plus 5 nearest deadlines (`prompt.ts:308-329`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
