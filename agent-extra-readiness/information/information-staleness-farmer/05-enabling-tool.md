# Stage 5 — Enabling tool

## Question

Does each alert name a callable tool that refreshes or replaces the stale item under `--seed 1`, and does that tool really mutate state?

## Intended contract (docs)

`lat.md/crops.md#Precision imagery and decision support:71-73` names `order_imagery`, `apply_imagery_prescription` and `get_imagery_status` as the imagery surface and says applying a prescription writes real multipliers. `lat.md/information-programs.md#Physical letters and light triage:47-49` says routing invokes an existing tool. The audit persona treats "one naming no usable tool" as a defect (prompt §2) and §3.5 asks whether alerts name a callable tool that refreshes or replaces the item.

## What works

- Both enabling tools are registered and reachable. `src/farmbench/tools/registry/imagery.ts#imageryToolEntries:17-66` exposes `order_imagery` (phase M/A/E) and `apply_imagery_prescription` (phase M/A/E); the seed-1 probe called both successfully.
- Argument reachability is real: schema fallbacks expose `fieldId`/`field_id`, `productId`/`product_id` for ordering and `orderId`/`order_id` for applying (`input-schema-fallbacks.json`, confirmed via `exportToolSchemas()`).
- **A manual refresh does work and mutates state.** At day 27, after creating 3 management zones with `soil_test {samplingMode:'precision_grid'}`, the probe ordered a fresh `satellite_ndvi` reading (`IMG-F-001-0-27-2`, valid to day 41) and `apply_imagery_prescription` returned `OK` with `costCents: 45000`. `field.variableIrrigation` went from `null` to three zone factors (`Z-01/02/03 = 0.84`). This is real state mutation and a paid ledger posting, not a notice.
- The enabling hint on the *zone* precondition is actionable: `applyImageryPrescription` returns `NO_MANAGEMENT_ZONES` with `enablingTool: 'soil_test', args: {samplingMode:'precision_grid'}` (`imagery.ts:239-250`), and the probe confirmed that tool created 3 zones.

## What is broken or missing for an AI agent

- **The stale alert names no tool at all.** The day-16 alert object is `{id:'imagery:…', kind:'event', message:'Imagery reading for F-001 is stale', severity:'low'}`; it has no `requires`, `enablingTool`, `args` or `expiresOn`. The only tool hint in the imagery module belongs to a different precondition (`soil_test` for zones), not to staleness.
- **The stale record's own enabling path is closed.** `applyImageryPrescription` returns `PRECONDITION_FAILED` for any order past `validUntilDay` (`imagery.ts:225-230`); the probe saw this on days 16, 17 and 18. So "follow the tool named by the alert" is impossible because no tool is named, and the obvious tool refuses the expired id.
- **The refresh recipe is undocumented for a text-only agent.** `lat.md/crops.md#Precision imagery and decision support:73` lists three tool names but never says that a stale reading must be *replaced by a new `order_imagery` call* with the same `fieldId`/`productId`, then applied. The provider prompt cheat-sheet (`lat.md/providers#Prompt module`) covers work orders, `sell_spot`, `store_grain`, `haul_load` and `schedule_delivery`, but not imagery refresh.
- **Letters fail the same test.** `manage_mail {action:'route'}` returned `{routedTo:'test_forage', matchesRequired:true}` yet `dispatched: null` in persisted state: `tools/registry/letters.ts:107` calls `routeLetter(state, letterId, toolName)` with no dispatcher, so the engine's optional `LetterActionDispatcher` (`engine/letters.ts:275-288`) is never supplied. Additionally `test_forage` is not a registered tool (the real action is `manage_forage {action:'test'}`), so even an injected dispatcher could not invoke it. The letters alert likewise names no tool.

## Fix

1. In `src/farmbench/engine/imagery.ts#imageryAlerts:308-313`, add `requires: 'order_imagery'`, `enablingTool: 'order_imagery'`, `args: {fieldId: order.fieldId, productId: order.productId}` and a distinct `staleOrderId` so the agent can replace the expired reading in one step.
2. Add a short `refresh_imagery` tool (or teach `apply_imagery_prescription` to accept `fieldId`+`productId` and auto-order a fresh reading) so the named lever is callable without reconstructing the two-step recipe.
3. For letters, pass a dispatcher callback from `tools/registry/letters.ts:107` into `routeLetter`, and change `LETTER_TEMPLATES.lab_report.requiredAction` from the non-existent `test_forage` to a registered tool id; otherwise reword `lat.md/information-programs.md#Physical letters and light triage` to "records routing intent only."

## Evidence citations

`src/farmbench/tools/registry/imagery.ts#imageryToolEntries:17-92`; `src/farmbench/engine/imagery.ts#applyImageryPrescription:216-250`, `#imageryAlerts:296-314`; `src/farmbench/tools/registry/letters.ts:104-119`; `src/farmbench/engine/letters.ts#letterDispatchRequest:245-264`, `#routeLetter:271-307`; `src/farmbench/tools/input-schema-fallbacks.json`; `--seed 1` probe fields `prescriptionDecision`, `letters.routing`, `imageryTimeline[15].prescriptionCode`.
