# Stage 4 — Night execution and the advisory trap (`generator_auto_transfer`)

**Gate: fully functional (source-verified); notice-only effect is honest.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Scheduler Night caller | `scheduler/index.ts#createSchedulerSystem` (1869–1876) | source-verified |
| Advisory-only rule no-ops | `automation.ts` (531–545) | source-verified |
| Notice-only effect honestly reported | `automation-effects.ts` (539–549), `automation.ts#NO_OP_EFFECT_CODES` (59) | source-verified |

## Complete trace

At Night a `security` rule resolves the switch; missing asset → `no_execution_seam` + advisory notice (no mutation); no power/backup → `power_unavailable`; otherwise `executeAutomationAsset` runs. The effect is the honest `AUTOMATION_GENERATOR_READY` notice stating it changes no state and that capacity/fuel were installed at purchase. It is in `NO_OP_EFFECT_CODES` (59), so no wear is charged — the direct cause of G-F1 (see stage 6). `advancePowerNight` runs after evaluation (640) and burns fuel on a carried outage. Control case (no asset/power/rule) leaves state unchanged. Evidence: source-verified; runtime not probed.

No independent finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (`generator_auto_transfer`)** is **fully functional** against current source. Live symbols for this path include `power-system.ts#GENERATOR_REGISTRATION_KW/#GENERATOR_REGISTRATION_FUEL_L/#lowGeneratorReserveAlert`, `automation.ts#executeAutomationAsset`, `useAutomationAsset`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
