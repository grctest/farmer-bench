# Subsoiler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-19-subsoiler.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - deep tillage runs through the generic Guided till chore, but there is no compaction profile, moisture-window verdict, fuel compare or root-zone benefit card.

## What the prompt asks for

- Make deep compaction a visible, diagnosable problem with a satisfying deep fix.
- Teach the high-draft trade-off: deeper relief costs much more fuel and time.
- Make the moisture window central: deep work in wet soil is worse than not doing it.
- Make depth and shank-spacing choices consequential and explainable.
- Keep wear, service, breakdown, repair and lay-up on the same asset page.
- Keep every pass traceable to compaction and crop response.
- Provide a Deep Tillage Planner, compaction profile, fuel compare, subsoiler asset page, shop compare and deep-tillage log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run a deep-tillage pass | yes | yes | no | Same "Prep a field (till)" action (`action-catalog.ts:53-62`); no deep-tillage distinction |
| See the compaction layer | no | no | no | `deepCompaction` and `rootingDepthCm` ride in `context.fields` (`observe-views.ts:1935-2120`) but are dropped by `view-model.ts:72` |
| Depth aligned to the layer | partial | partial | no | Generic numeric depth input (`action-catalog.ts:544-561`) |
| Shank spacing choice | no | partial | no | Only if the generated schema declares it |
| Moisture-window verdict | no | no | no | `soilWaterMm` and trafficability exist in the observation but are not shown |
| Fuel compare vs shallow tillage | partial | partial | no | Generic preview details; no comparison line |
| Cost honesty before confirm | partial | partial | no | Generic preview (`preview-results.tsx:12-58`) |
| Condition / service / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Deep-tillage log | partial | partial | no | Local journal + generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No compaction profile.** The vertical soil strip with layers and a highlighted hardpan has no counterpart; the values are in the observation but not on screen.
- **No too-wet or too-shallow verdict.** A pass that stops above the layer is not called out before or after confirmation.
- **Fuel is not prominent.** The high fuel line and the shallow-cultivator comparison are not shown next to the benefit.
- **Spacing is unexplained.** The relationship between shank spacing and the layer is not described even when the field exists.
- **No moisture window.** The planner cannot say "wet soil smears - wait" or offer the next window.
- **No root-zone benefit card** carried into the next crop season.
- **Wear is invisible.** A worn subsoiler's lower relief never reaches the preview.
- **No asset page or shop compare** (7-day lead, 150 hp, 3 m).

## Proposed UX

- **Deep Tillage Planner** from a field's Break hardpan chip: field picker with compaction depth, moisture, trafficability and no-till badges; depth slider aligned to the compacted layer; shank-spacing selector; preview of relief, fuel, hours, cost and a "too wet / too shallow" verdict.
- **Compaction profile:** a vertical soil strip with layers, the hardpan highlighted, and a before/after outline plus a text alternative ("hardpan at 28-36 cm, moderate").
- **Fuel compare:** "This pass: 84 L. A shallow cultivator would use 22 L but would not reach the layer."
- **Root-zone benefit card** in the next crop season.
- **Subsoiler asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 7-day lead, 150 hp, 3 m.
- **Primary flow:** field shows "roots restricted - yield risk" -> planner reads the layer and moisture -> depth/spacing -> preview with fuel -> Deep till -> profile opens and next season's crop card shows better rooting.

## Data and server needs

- Surface `deepCompaction`, `rootingDepthCm`, `compaction`, `soilWaterMm` and `trafficable` from the field observation into the UI projection (they already arrive in `context.fields`).
- Return typed `start_work_order` preview details: relief estimate, fuel litres, cost, hours, moisture verdict and "too shallow" warning.
- Persist a compaction-profile history and a crop-season rooting note in records.
- Add machine condition/hours and catalog specs to the asset page and shop card.

## Accessibility

- Depth and spacing controls are arrow-key operable; the fuel compare is read before the primary action.
- The compaction strip has a text alternative.
- Warning states use icon + text, not colour alone.
- Reduced motion removes profile animation.
- Units are shown (cm/in, L, h, hp, m, ac); money uses separators.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The fuel cost and the expected benefit are both shown before confirming.
- [ ] A pass too shallow to reach the layer is called out.
- [ ] Wet or frozen ground is refused with a next window.
- [ ] The compaction profile and the crop response are inspectable afterwards.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] Retrying a rejected pass does not double-charge or double-rip.

## Core dependencies (out of scope)

- The exact compaction-relief, root-uptake and yield response, fuel uplift and draft math are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth/tyre calibration exists only if the engine consumes it.
- Repair quotes, downtime and auction economics are engine numbers.
