# Stage 3 - Automation rules

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `set_automation`, `buy_automation assetKind=irrigation_controller`, `activate_work_order` registered |
| Reachable | Pass - asset bound, power available |
| Executed | Pass (source) - `runNightAutomations` is called in the scheduler Night pass |
| Effective | Pass (source) - irrigation timer proposes an order; other kinds execute bound assets |
| Observable/recoverable | Pass - `needs_activation` notice, `no_execution_seam`, `power_unavailable` |
| Settled/durable | Pass (source) - throttled once per night |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Irrigation timer proposes a work order and notice | `src/farmbench/engine/automation.ts#runNightAutomations` | SV |
| Other rules require a powered, bound asset | `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules`, `#assetForRule` | SV |
| Asset effects are real Night effects | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` | SV |
| Rule kinds are a closed list | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` | SV |
| Night scheduler runs automations first | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` | SV |

## Trace

- Tool: `set_automation` (M/A/E).
- Availability: bound asset id.
- Handler mutation: rule records.
- Night: automations → carry-over → dispatch.
- Persisted state: rule list validated.
- Observation: status effects.
- Ledger/NAV: annual maintenance and labour charges.
- Rejection/recovery: invalid binding refused.

## Notes

A proposed irrigation order still needs activation, which is the correct agency boundary.
