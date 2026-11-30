# Stage 4 — Night execution and the advisory trap (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Scheduler Night caller | `scheduler/index.ts#createSchedulerSystem` (1869–1876) | source-verified |
| Rule-bound asset executes once | `automation.ts` (522–581), asset loop (588–626) | source-verified |
| Advisory-only rule no-ops | `automation.ts` (531–545) | source-verified |

## Complete trace

At Night a non-irrigation `overnight_work_continuation` rule resolves its asset. Missing asset → `no_execution_seam` + advisory notice (no mutation); no power/backup → `power_unavailable` + notice; otherwise `executeAutomationAsset` runs once and `wornAssets` prevents a second run. The asset loop skips unbound assets (`no_enabled_rule`). `advancePowerNight` runs after evaluation (640). Control case (no asset/power/rule) leaves state unchanged. Evidence: source-verified; runtime not probed.

No finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (`egg_collector`)** is **fully functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
