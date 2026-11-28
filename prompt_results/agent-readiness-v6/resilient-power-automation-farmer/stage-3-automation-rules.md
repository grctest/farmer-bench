# Stage 3 — Automation rules

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`, `activate_work_order`; threshold/amount bounds, power gates, stale-order cancellation, proposed-order creation, real irrigation settlement.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | scheduler/operations tools registered once. | source-verified |
| Reachable | power gate + asset prerequisites. | source-verified |
| Executed | Night automations create proposed orders; activation binds resources. | source-verified |
| Effective | irrigation effects reach field state. | source-verified |
| Observable/recoverable | proposed vs active orders visible; enabling tools named. | source-verified |
| Settled/durable | one settlement per active order. | source-verified |
| Repeatable/economical | duplicate-night prevention. | source-verified |

## Complete trace
- **Tool/action and schema:** `set_automation`, `buy_automation`, `activate_work_order`.
- **Handler:** `tools/registry/scheduler.ts#schedulerToolEntries`; `tools/registry/infrastructure.ts`.
- **Engine mutation:** `automation.ts#runNightAutomations` → `automation-effects.ts#applyAutomationEffect`.
- **Scheduler/Night caller:** `scheduler/index.ts#runScheduler`.
- **Persisted state/invariants:** bounded rules/assets; `assertInfrastructureState`.
- **Observation/alert:** automation status; outage/failure notices.
- **Ledger/NAV:** irrigation cost posted once.
- Exact symbols: src/farmbench/engine/automation.ts#runNightAutomations; src/farmbench/engine/automation-effects.ts#applyAutomationEffect; src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries.

## Positive path
Set an irrigation timer with a powered controller; assert a proposed order activates and irrigates.

## Negative / guard path
Set a stale/unpowered rule; assert cancellation with priced sunk cost and no field effect.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
