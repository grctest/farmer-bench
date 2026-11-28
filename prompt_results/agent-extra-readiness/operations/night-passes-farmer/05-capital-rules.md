# 05 — Capital rules

## Question
Do capital automations produce real effects, not just notices?

## Documented intent
`lat.md/scheduler.md#Capital automation`: profiles publish capital/maintenance/power/labour bands; assets act through real inventory and herd seams; each night wears the asset once.

## Source-verified trace
`src/farmbench/engine/automation.ts:388-391` calls `chargeAutomationAnnualMaintenance` and `chargeAutomationLabourNight` (real ledger entries); `:386` drainage and `:387` waste post state changes. Rule-bound assets call `executeAutomationAsset` (`:573`, `:617`) → `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` for real inventory/herd effects, gated by power/backup load (`:547-561`). Unbound-but-enabled assets run in the second loop (`:588-626`), reporting `no_enabled_rule` when no rule binds them. This **resolves** the stale "continuous automation claim contradicts rule-bound-only loop" finding: both paths now exist with explicit reasons.

## Verdict
**WORKS (source-verified)** when a serviced asset and power exist; the unbound case is now an explicit reason rather than a silent omission.

## Fix
None for the code. Optionally surface the `no_enabled_rule` reason in `get_automation_status` (see `01-orientation.md`).

**Evidence:** source-verified (`automation.ts:386-391`, `:547-626`, `automation-effects.ts#applyAutomationEffect`, `advanced-systems-state.ts:73` doc).
