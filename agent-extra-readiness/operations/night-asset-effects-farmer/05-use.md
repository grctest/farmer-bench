# Stage 5 — Use

## Question

Does `useAutomationAsset` record use and charge wear once per night (not per call, not per rule, not per phase)?

## Intended contract (docs)

`lat.md/scheduler.md#Capital automation` (line 61): "Each executed night wears the asset by one point through `useAutomationAsset` (once per asset per Night, however many rules use it)."

## What works

- `src/farmbench/engine/automation-assets.ts#useAutomationAsset:281-304` decrements `conditionPct` by exactly one and returns a new state; it is not itself a per-call accumulator.
- Single-charge is enforced by a `wornAssets` set local to `runNightAutomations` (`src/farmbench/engine/automation.ts:72`, added at `:242` and `:270`, checked at `:222` and `:257`). A rule-owned asset is skipped by the continuous loop; a second rule for the same asset is short-circuited as `shared_rule_asset` (`:222-230`).
- `--seed 1` P3 probe A: one feeder + one rule → condition `99` after one night (not `98`). P4 probe B2: two assets sharing `ruleKind:'security'` plus three `security` rules → each asset went `100→99`, never lower. P5's 365-day probe measured `maxWearInOneNight:1` and **zero** nights with wear > 1 for both assets. The "wear charged twice per night" seam is **not present** on any exercised path.

## What is broken or missing for an AI agent

- **Wear is decoupled from effect.** `runNightAutomations:267-271` calls `useAutomationAsset` *before* `applyAssetEffect` and never consults the effect result. P7 probe A: 100 nights of wear, only 7 feed deliveries, and 92 nights where the asset wore with **no effect notice at all** (by day 8 the herd `head` was 0 with 1708 kg feed still in inventory, so `autoFeed:58` returned `notes:[]` — P9). P3 probe D days 98–105 show the same: condition falling while no feed effect fires. This is the punitive half of the suspected seam — wear is single-charged but charged for idle nights.
- **The `shared_rule_asset` execution is reported as `applied:true`.** `automation.ts:222-230` marks a rule applied even though the `continue` skips `applyAssetEffect`. P4 B2 produced `asset_executed:security_camera:shared_rule_asset` for rules `SEC-2`/`SEC-3` that did nothing (finding F6).
- **Single-charge is a property of one caller, not the helper.** `wornAssets` is local to one `runNightAutomations` invocation; a second call in the same Night would double-wear. Today the only production caller is `scheduler/index.ts:991` (night-only predicate at `:990`), so current behavior is correct.

## Fix

1. Compute the effect first, then wear only when the effect actually mutated state or emitted a real effect note (e.g. gate on `effect.notes.some(n => n.code !== 'AUTOMATION_NO_FEED')` and `effect.state !== state`); skip wear for empty-effect nights (finding F2).
2. Set `applied:false` and reason `asset_already_executed_tonight` on the `wornAssets.has` branch, carrying the asset id (finding F6).
3. Make wear idempotent per Night in state (e.g. `lastWearYearIndex/lastWearDay` on `AutomationAssetState`) so the guarantee survives additional callers.

## Evidence citations

`--seed 1` P3 A `condition:99`; P4 B2 `after` conditions both `99`, `shared_rule_asset` notices; P5 `maxWearInOneNight:1`, `nightsWithWearGt1:0`; P7 A `nightsWithDelivery:7`, `nightsWithNeitherNoticeButWorn:92`; P9 `herd.head:0`, `notes:[]`; `src/farmbench/engine/automation.ts:72,222-230,242,257,267-271`; `src/farmbench/engine/automation-assets.ts#useAutomationAsset:281-304`; `lat.md/scheduler.md#Capital automation`.
