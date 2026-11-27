# Stage 6 — Missing fidelity

## Question

Do removed records leave totals, counts and derived fields consistent with the remaining view?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` says fidelity never changes canonical state; `lat.md/tools.md#Observations` requires the compact view to expose truthful counts (`workOrderCount`, `noticeCount`, `fieldCount`) alongside the record arrays. `src/farmbench/runner/observability.ts#applyObservability:250-251` tells the agent "Missing records are deliberately omitted rather than silently truncated," which implies the reported counts should describe what is actually present.

## What works

- **`missing` removes records deterministically.** `withoutRecord` (`observability.ts:139-147`) filters on `unitDraw(...) >= 0.2`, i.e. roughly 20% of each named array is dropped; the draw is seeded by level, clock and record id, so it is reproducible.
- **Two of three derived counts are kept consistent.** The missing branch rewrites `workOrderIds`, `workOrderCount` and `noticeCount` from the filtered arrays (`:243-246`). The `--seed 1` probe confirms `workOrderIds` matches `workOrders` (`woIdsMatch=true`), and `noticeCount 0→0`, `workOrderCount 0→0` where the opening view has none.
- **State remains untouched.** The purity probe showed canonical state and raw observation unchanged after all transforms.

## What is broken or missing for an AI agent

- **`fieldCount` is stale after fields are removed.** The missing branch never assigns `fieldCount`. The `--seed 1` opening has exactly one field, `F-001`; the probe returned `fields 1→0` while `fieldCount 1→1` (`fieldDesync=true`). An agent sees "1 field" and an empty field list simultaneously — a self-contradictory view that can drive a planting or irrigation decision against a field that is not shown. This is finding F3.
- **Other derived fields are not reconciled.** `capacity` (`active/queued/paused/machineSlots/crewSlots`) and `domains` are spread unchanged even when `workOrders` are thinned; the probe confirms `capacity unchanged=true`, `domains unchanged=true`. When a seed/day actually has queued work orders, the view can report a nonempty queue with zero visible orders.
- **`createRun({observability:'missing'})` throws**, so although the session-level transform works, the level cannot be created through the canonical run factory (finding F4). CLI still reports `observabilityLevel: missing` and a distinct `finalHash feb09cf595…`.
- **Recovery advice is only partly actionable.** The note says to "use history tools to recover retained records," but `applyAgentObservability` also thins arrays named in `MISSING_RECORD_KEYS` (including `records` and `entries`) for read tools (`observability.ts:271-295,357-362`), and no canonical read tool exists (finding F7).

## Fix

1. Add `fieldCount: fields.length` to the returned object in the `missing` branch of `applyObservability` (near `observability.ts:242-246`); likewise recompute any other count whose backing array was filtered.
2. Derive `capacity.queued`/`paused` from the filtered `workOrders` or document that capacity is a canonical-state channel exempt from the view.
3. Unify the `missing` level's representability (F4) and provide a canonical read tool (F7).

## Evidence citations

`src/farmbench/runner/observability.ts#withoutRecord:139-147`, `#applyObservability:224-254`; `src/farmbench/engine/observe.ts#Observation:565-838` (`fieldCount`, `workOrderCount`, `noticeCount`, `capacity`); `--seed 1` probe fields `view level=missing fields=0 fieldCount=1 …`, `missing fieldCount=1 fields.length=0 fieldDesync=true`, `woIdsMatch=true`, `capacity.queued unchanged=true`.
