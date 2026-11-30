# Stage 5 — Replant or write-off

Drowned stands must trigger a real replant or abandonment settlement.

## What works
`agronomy.ts:1341-1349` marks a stand failed on drown conditions; `plant_field` is replantable on `stage === 'failed'` or `replantRecommended === true` (`src/farmbench/tools/registry-work-order-planting.ts:592-593`), so a write-off followed by a fresh stand is reachable and charged. `get_replant_advice` is a registered tool and alerts advertise it.

## What is broken or missing for an agent
There is no dedicated `replant_field` tool, and the playbook's `replant_field` action id does not perform the stand mutation; the agent must combine two surfaces. See `findings-and-fixes.md#F5`.

## Fix
Expose a single replant alias that opens the work order and clears the failed stand under one tool call.

## Evidence
[S] source-verified, [R] runtime-probed. No state mutation performed in this audit.

## Renewal (current source)

Stage is partially functional: drowned stands are settled as failed (`agronomy.ts:1341-1349`) and `plant_field` is replantable on `stage:'failed'` (`registry-work-order-planting.ts:592-593`), but `applyReplantFieldCompletion` (`water-operations.ts:703`) has no production caller (F2), so the playbook's `replant_field` action does not restore a stand.
