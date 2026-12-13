# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `irrigation_timer` is a valid rule kind | Pass | source-verified | `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381); `set_automation` validates (`tools/registry/operations.ts:415-421`) |
| Binds the controller | Pass | source-verified | `automation-assets.ts#assetForRule` (372-396) matches profile `ruleKind: 'irrigation_timer'` |
| Controller is the pivot-tuning asset | Pass | source-verified | `automation-effects.ts#autoIrrigationTuning` (415-463) reached from the effects switch (818-819) |
| Field required for the timer | **Partial** | source-verified | `set_automation` does not require `fieldId` for `irrigation_timer`; a missing field only surfaces at Night as `field_missing` (`automation.ts:537-548`) |
| Unbound rule is intent | Pass | source-verified | `no_execution_seam` + advisory (`automation.ts:694-711`) applies to the non-irrigation path; the timer branch still creates a work order |
| Exact enabling tool | Partial | source-verified | advisory has no `enablingTool` (702-710); timer `needs_activation` row does carry `activate_work_order` + target id (671-682) |
| `assetId` discoverable | **Fail** | source-verified | read at `operations.ts:462`, hidden from the provider schema (IC-M3) |

## Trace

`set_automation {ruleType:'irrigation_timer', fieldId, triggerPct, amount}` -> rule persisted -> Night timer branch (`automation.ts:517-684`) -> optional controller tuning, then a proposed `irrigate_run` work order (or auto-activation, IC-H1). The controller asset is not required for the timer to propose an order; it is required for tuning and for auto-activation.
