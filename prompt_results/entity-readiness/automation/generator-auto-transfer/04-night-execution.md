# Stage 4 - Night execution and the advisory trap

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: Night order is traced statically and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | No Night tool call: Night is non-interactive and `runNightAutomations` runs inside the scheduler tick. Agents commit with `set_automation` in the Evening. | `src/farmbench/engine/scheduler/index.ts` 2307-2314; `src/farmbench/engine/clock.ts#PHASE_WINDOWS.night` (`interactive: false`) | source-verified |
| Registration/availability predicate | `runNightAutomations` runs on every `night` phase of the scheduler system, with `context.seed` when supplied and the default seed `'farmbench'` otherwise. | `automation.ts` 547-550; `scheduler/index.ts` 2307-2313 | source-verified |
| Handler | For each enabled non-irrigation rule: `assetForRule`; if undefined → `no_execution_seam` + `AUTOMATION_RULE_ADVISORY`; if no power → `power_unavailable` + `POWER_UNAVAILABLE`; else `executeAutomationAsset`. | `automation.ts` 561-803 (743-802) | source-verified |
| Engine mutation | `executeAutomationAsset` applies the effect, appends effect notices, computes `didWork`, and only then calls `useAutomationAsset` (condition −1). The advisory branch only appends a notice. | `automation.ts` 226-262; `automation-assets.ts#useAutomationAsset` (247-270) | source-verified |
| Scheduler/Night caller | `createSchedulerSystem` runs `runNightAutomations` before paused-order carry-over and dispatch; after rule evaluation `advancePowerNight` burns outage fuel. | `scheduler/index.ts` 2307-2314, 2341-2344; `automation.ts` 857-859 | source-verified |
| Persisted state/invariants | `automation.rules` (unchanged by Night), `automationAssets.assets[].conditionPct`, `extendedSystems.power`, `lastAutomationNight.executions`, notices. | `automation.ts` 57-83, 846-874 | source-verified |
| Observation | `get_power_status` returns `lastNightExecutions`; the scheduler also appends one `AUTOMATION_EXECUTED` notice per execution with the reason and any enabling tool. | `operations.ts` 1028-1029; `scheduler/index.ts` 2316-2339 | source-verified |
| Ledger/NAV settlement | Advisory nights post nothing. Executed switch nights post no ledger entry for the effect; fuel is posted later in `advancePowerNight`. | `automation.ts` 857-859; `power-system.ts#advancePowerNight` (361-434) | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| A rule with no serviced asset records `no_execution_seam` and emits `AUTOMATION_RULE_ADVISORY`. | `automation.ts` 749-767. | source-verified |
| The advisory changes no farm state beyond appending the notice. | `appendAutomationNotice` is the only mutation in that branch (`automation.ts` 167-193, 757-766). | source-verified |
| An advisory-only rule is not counted as a working loop: the execution is `applied: false`. | `automation.ts` 750-755; `applied: outcome.didWork` only on the execute path (794-802). | source-verified |
| The switch executes only when a serviced asset is found; a worn (0%) asset is excluded. | `assetsForRuleKind` filters `conditionPct > 0` (`automation-assets.ts` 330-339). | source-verified |
| On a non-outage night the switch's effect is notice-only and does not wear (didWork false). | `NO_OP_EFFECT_CODES` contains `AUTOMATION_GENERATOR_READY` (`automation.ts` 151-164); `didWork` at 249-256. | source-verified |
| On a carried outage night with a bound rule the switch is worn by 1. | `carriedOutage` (`automation.ts` 244-246) makes `didWork` true (254) → `useAutomationAsset` (258-259). | source-verified |
| Without any enabled rule the switch is never worn, although it still carries outages. | Wear only happens inside `executeAutomationAsset`, reached only from the rule or bound-asset loops (`automation.ts` 794-802, 836-844). | source-verified |
| A bound but unpowered asset emits two `POWER_UNAVAILABLE` notices. | The rule branch (768-783) and the asset branch (820-835) both run because `wornAssets` is not stamped on the power failure. | source-verified |

## Findings

### GAT-12 - Power-failure recovery guidance is duplicated and not machine-readable (Low)

When a bound switch cannot run for lack of power, both the rule loop and the asset loop append a `POWER_UNAVAILABLE` notice (different ids, same cause), neither notice carries an `enablingTool`, and the `NOTICE_TOOL_BY_CODE` fallback for `STORM_GRID_OUTAGE` points at `report_grid_outage`, which answers `ALREADY_OUT` while the outage is active. Separately, `AUTOMATION_GENERATOR_READY` always says "on standby" even on a carried outage night when the generator is running.

- **Fix:** in `automation.ts` stamp `wornAssets` (or a power-failed set) when the rule branch hits `power_unavailable`, pass `enablingTool: 'refuel_generator'` to `appendAutomationNotice`, change `observe-alerts.ts`'s `STORM_GRID_OUTAGE` mapping to `get_power_status`, and branch the generator notice message on `carriedOutage`.
- **Positive regression:** a bound switch during an outage with 0 L yields exactly one `POWER_UNAVAILABLE` notice with `enablingTool: 'refuel_generator'` and no condition loss.
- **Negative regression:** with the grid up, the switch's notice reads standby and its condition is unchanged.

### GAT-05 (summary) - Wear follows rule execution, not outage carrying

Detailed in [06-condition-service.md](06-condition-service.md). In this stage it means an unbound switch carries outage load and burns fuel with no condition cost, while a bound switch wears on the same night only because the rule ran.
