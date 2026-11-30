# Stage 4 — Night execution and the advisory trap (`irrigation_controller`)

**Gate: timer work-order path passes; controller execution fails (I-F1).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Scheduler Night caller | `scheduler/index.ts#createSchedulerSystem` (1869–1876) | source-verified |
| Timer emits `needs_activation` work order | `automation.ts` (503–519) | source-verified |
| Timer branch `continue`s before asset path | `automation.ts:520–521` | source-verified |
| Asset loop skips irrigation-bound assets | `automation-assets.ts#boundAssetIdsForRules:323` | source-verified |

## Complete trace

- **Executed (work order):** with an enabled `irrigation_timer`, `runNightAutomations` resolves the field, gates on `triggerPct ?? 40` moisture, staleness, power and any pending order, then `createWorkOrder` with `operation:'irrigate_run'` and `effectData {kind:'irrigate_field', mm: rule.amount ?? 6}`. Execution reason is `needs_activation` naming `activate_work_order` — this is an intent, not delivered water until activated.
- **Executed (controller) — fails:** the branch `continue`s at 521, so `assetForRule` (525) is never reached for irrigation. The asset loop (588–626) only executes assets in `boundAssetIdsForRules`, which excludes `irrigation_timer` rules (323). `applyAutomationEffect`'s only caller is `executeAutomationAsset` (grep), so `autoIrrigationTuning` has no route to Night.
- **Control case:** no asset, no power, no rule → no state change (the maintenance/labour/power helpers are no-ops when their seams are absent).
- **Evidence:** source-verified; runtime not probed.

See I-F1/I-F2 in `findings-and-fixes.md`.

## Renewal (current source, 2026-11-30)

**Stage 4 — Night execution and the advisory trap (`irrigation_controller`)** is **mostly functional** against current source. Live symbols for this path include `runNightAutomations`, `assetForRule`, `boundAssetIdsForRules`, `executeAutomationAsset`, `automation-effects.ts#autoIrrigationTuning`, `AUTO_IRRIGATION_UNIFORMITY_GAIN`, `sellAutomationAsset`, `get_power_status`, `assertStateInvariants`. Fully functional now: the timer branch executes the bound controller, closing I-F1/I-F2. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
