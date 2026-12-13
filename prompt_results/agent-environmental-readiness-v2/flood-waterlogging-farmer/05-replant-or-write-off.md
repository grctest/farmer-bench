# Stage 5 - Replant or write-off

Goal: drowned stands trigger a real replant or abandonment settlement.

Status: **works through the live paths; one dead helper remains.**

## What works

- Drowning is a real kill gate: 10 mm pond depth or 0.75 WFPS fails the stand
  (`src/farmbench/engine/crop-kill-gates.ts:44`-`45`, `:221`), and the field tick and zone
  tick share the gate (`lat.md/spatial-realism.md#Field zones`).
- Replanting a failed stand is a first-class path: the planting tool treats
  `stage === 'failed'` or `replantRecommended` as replantable instead of refusing an existing
  stand (`src/farmbench/tools/registry-work-order-planting.ts:792`-`798`), and the completion
  path mirrors the same predicate (`src/farmbench/engine/crop-completion.ts:770`-`774`).
- The `replant_squeeze` incident playbook is real: `order_seed` mints a seed lot and
  `replant_field` resets the failed stand to `planted` with a 0.85 yield factor and consumes the
  seed (`src/farmbench/engine/emergency-response.ts:137`-`154`, `:194`-`250`). It is reachable
  through `respond_to_incident` and auto-opened by the `replant_squeeze` event
  (`events.ts:1123`-`1131`).
- Writing off is possible: termination is allowed for a failed stand
  (`src/farmbench/tools/registry-work-orders.ts:223`-`230`), and failed stands are refused at
  harvest with `ZONE_FAILED`/`ZONE_NOT_MATURE` rather than silently settled.
- Replant economics are advisory but present: remaining-season GDD (`varieties.ts`) and
  replant triggers (`timing-curves.ts#replantTriggered`) share the same path as planting advice.

## What is broken or missing

- `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:813`) has no
  production caller; its only wrapper is `replantFieldWorkOrderAlias` (`:830`), which is itself
  uncalled and not registered as a tool. It duplicates what `applyPlaybookAssetEffect` already
  does. An operator reading the symbol list would think there is a dedicated replant work
  order, but there is not. See FLO-05.
- There is no single "replant or abandon" decision tool: the agent must compare a plant order,
  a terminate order and the incident playbook itself, with no consolidated cost/benefit
  readout beyond advisory remarks.

## Fix

Delete `applyReplantFieldCompletion`/`replantFieldWorkOrderAlias` or wire the alias to a
registered water-operations action backed by the existing playbook effect. Optionally add a
read-only `replantDecision` block (remaining GDD, expected yield factor, seed cost, terminate
cost) to the field read.

Positive regression: one replant authority with a registered entry point.

Negative regression: the incident playbook's `replant_field` behavior and hashes are
unchanged.
