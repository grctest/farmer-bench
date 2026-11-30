# Stage 3 — Automation rules (resilient-power farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`, `activate_work_order`: threshold/amount bounds, power gates, stale-order cancellation, proposed-order creation, qualified activation, real irrigation settlement.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Automation/rule and work-order actions registered once. | source-verified |
| Reachable | `powerAvailable:155` gates automation; activation prerequisites in `registry-work-order-activation.ts:129`. | source-verified |
| Executed | `runNightAutomations:376` → `applyAutomationEffect:507` → proposed orders; `activateOperationWorkOrder:129`. | source-verified |
| Effective | Effects touch field/herd state; `applyFieldOperationCompletion` at `crop-operations.ts:1208`. | source-verified |
| Observable/recoverable | `get_automation_status` and observation expose rules and proposed orders. | source-verified |
| Settled/durable | Orders carry ids/conditions; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Duplicate-night prevention in Night automation path; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `set_automation(ruleType=irrigation_timer, ...)`, `buy_automation(assetKind=irrigation_controller)`, `activate_work_order(workOrderId)`.
- **Registration/availability:** operations/infrastructure/scheduler/tool entries; `TOOL_REGISTRY:579`.
- **Handler:** automation and work-order handlers.
- **Engine mutation:** `automation.ts#runNightAutomations:376` calls `automation-effects.ts#applyAutomationEffect:507`; scheduler creates proposed orders and activation completes them.
- **Scheduler/Night caller:** Night automation and `scheduler/index.ts` are live callers.
- **Persisted state/invariants:** rules, proposed/active orders; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`, automation status.
- **Ledger/NAV:** irrigation completion charges post once through `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/automation.ts:376`; `src/farmbench/engine/automation-effects.ts:507`; `src/farmbench/tools/registry-work-order-activation.ts:129`; `src/farmbench/engine/crop-operations.ts:1208`.

## Positive path
Set an irrigation timer under available power; assert a proposed order appears and activation irrigates the field.

## Negative / guard path
Attempt activation during an outage with no generator; assert a power-gate rejection and no field mutation.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
