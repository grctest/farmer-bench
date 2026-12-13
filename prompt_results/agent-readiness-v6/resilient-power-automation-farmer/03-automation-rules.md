# Stage 3 - Automation rules

**Verdict: Executed and Effective in source. Standing rules create real work orders, activate only on a qualified resource, and stale proposals are cancelled.**

`set_automation` writes one bounded standing rule (kind, field/herd scope, optional asset binding, bounded `triggerPct` 0..100 and `amount` 0..24). At Night, `runNightAutomations` evaluates enabled rules: an irrigation timer below its moisture threshold proposes an `irrigate_run` order, cancels stale proposals, and auto-activates only when the config flag, controller asset, power and a free qualified operator all line up. Non-irrigation rules execute only through a serviced asset bound unambiguously.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `set_automation` | `operations.ts:387-520` | source-verified |
| Exposed | `buy_automation assetKind=irrigation_controller` | `operations.ts:673` → `buyAutomationAsset` (`automation-assets.ts:149`) | source-verified |
| Exposed | `activate_work_order` | `scheduler.ts:372-445` | source-verified |
| Reachable | rule bounds and scope validation | `VALIDATION_ERROR` for trigger/amount out of band (`operations.ts:430-448`), `UNKNOWN_FIELD`/`UNKNOWN_ID` (`:449-458`), feeder must bind one herd (`:459-466`), asset-kind/rule mismatch (`:467-490`) | source-verified |
| Executed | Night caller | `createSchedulerSystem` → `runNightAutomations` at Night (`scheduler/index.ts:2236-2245`) | source-verified |
| Effective | rule evaluation | `runNightAutomations` (`automation.ts:498-823`) | source-verified |
| Effective | threshold uses field moisture | `moisturePct = (1 - waterStress(soil)) * 100`, `triggerPct ?? 40` (`:549-559`) | source-verified |
| Effective | stale proposal cancellation | `isPastAutoCancelThreshold` + `cancelWorkOrder(order,'automation_stale')` (`:560-585`) | source-verified |
| Effective | power gate before work | `powerAvailable` checks (`:586-612`, `:713-770`) with `POWER_UNAVAILABLE` notices |
| Effective | activation needs controller and operator | `autoActivateIrrigationEnabled`, `freeQualifiedIrrigationOperator` (`:672-690`) | source-verified |
| Effective | proposed order carries the effect | `createWorkOrder` with `effectData {kind:'irrigate_field', mm}` (`:647-662`) | source-verified |
| Effective | one execution per asset per night | `wornAssets` set (`:514`, `:772`) | source-verified |
| Observable | execution log persisted | `lastAutomationNight` (`:790-805`), read back by `get_automation_status` / `get_power_status` | source-verified |
| Settled | water/energy settled by the work-order effect, not the rule | effect data consumed by the scheduler; no ledger post in the rule itself | source-verified |
| Runtime | an irrigation cycle | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Caller cannot force a rule to run without power | `powerAvailable` gate (`automation.ts:586`, `:713`) | source-verified |
| Caller cannot force activation without a controller and operator | activation branch (`:672-690`) | source-verified |
| Rule with no resolvable field reports rather than crashing | `field_missing` (`:540-548`) | source-verified |
| Advisory rule with no usable asset explains the enabling tool | `AUTOMATION_RULE_ADVISORY` (`:690-712`) | source-verified |
| Rule is not executed twice on the same asset in one night | `wornAssets` (`:514`, `:772`) | source-verified |

## Gaps

- None established beyond the general prerequisite gap in [02-power.md](02-power.md): automation runs only when the power gate passes, and the gate's switch requirement is the one under question in P-39-02.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
