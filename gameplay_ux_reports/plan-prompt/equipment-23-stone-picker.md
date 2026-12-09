# Stone picker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-23-stone-picker.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - stone picking is only a raw work-order operation, with no stone survey, crop-tolerance meter, slow-pass notice or dockage forecast.

## What the prompt asks for

- Make the stone load visible: field stone class, crop tolerance ceiling and a before/after meter.
- Teach that picking is selective: it pays above the ceiling and wastes a slow pass below it.
- Make the 3 ac/h capacity felt, because choosing the right field matters.
- Link stone removal to the harvest consequence that is actually modeled (dockage), without overpromising.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every pass traceable to the field's stone history.
- Provide a Stone Picking Planner, stone survey card, slow-pass notice, picker asset page, shop compare and picking log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pick stones | no | partial | no | `stone_pick` is a work-order operation (`equipment.ts:21`); no Guided action |
| See stone load and ceiling | no | no | no | `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick` already ride in the field observation (`observe-views.ts:2067-2083`) but are dropped by `view-model.ts:72` |
| Below-ceiling warning | no | no | no | Engine outcome only; no pre-pass warning |
| 3 ac/h time cost | no | no | no | Catalog `acres_per_hour` (3) is not shown anywhere |
| Dockage improvement forecast | no | no | no | No dockage projection is rendered |
| Condition / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Picking log with before/after | partial | partial | no | Local journal + generic records (`records.ts:135`) |
| "No stone survey" empty state | no | no | no | No stone panel exists |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Guided entry point.** The player must find the work-order tool and type `stone_pick`.
- **The stone data is already delivered but unused.** Stone load, ceiling and bruise risk are computed in the observation and travel in `context.fields`, yet no screen reads them.
- **No survey card.** There is no shaded field map, ceiling line or plain verdict ("Above tolerance: picking pays" / "Below tolerance: skip").
- **No slow-pass notice.** The 3 ac/h rate and the hours for a field are not shown, so the capacity lesson is lost.
- **No dockage forecast.** The modeled harvest consequence is not shown before or after the pass.
- **Below-ceiling passes are silent.** The player cannot see that the pass would cost more than it saves.
- **No asset page or shop compare** (75 hp, 2.4 m, 3 ac/h).

## Proposed UX

- **"Stone load high" card** on a field before potato planting or harvest: stone class, crop tolerance, acres, hours estimate.
- **Stone Picking Planner:** field picker with stone class, crop tolerance, acres and an hours estimate; depth/screen controls if exposed; preview of stone removed, dockage gain, fuel, hours and cost.
- **Stone survey card:** a small field map shaded by stone load, the crop ceiling line, and a plain verdict.
- **Slow-pass notice:** "At 3 ac/h this field takes 14 h - plan around the window", with the window end.
- **Picker asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 2.4 m, 3 ac/h.
- **Primary flow:** field card "Stone load: high (above crop tolerance)" -> planner -> preview -> Pick -> stone meter falls and the dockage forecast improves.

## Data and server needs

- Surface the existing `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct` and `stoneAfterPick` values from `context.fields` in the field panel.
- Show "no stone survey" when the field has no stone data rather than implying a clean field.
- Return typed `stone_pick` preview details: acres, hours, diesel, cost, stone removed, expected dockage improvement.
- Add the modeled harvest consequence (dockage) to the harvest preview so the chain is visible.
- Add machine condition/hours and catalog throughput to the asset page and shop card.

## Accessibility

- The planner is fully operable by keyboard; the primary action follows the preview.
- The stone map has a table alternative and uses labels as well as shading.
- Warning states use icon + text.
- Reduced motion removes map animation.
- Units are shown (ac, ac/h, h, L, hp, m, t); money uses separators.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The stone load and crop tolerance are shown as a comparable meter.
- [ ] A below-ceiling field is warned, and the result is honestly small if forced.
- [ ] The 3 ac/h time cost is prominent before confirming.
- [ ] The harvest consequence that is actually modeled is visible after the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The picking log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-pick.

## Core dependencies (out of scope)

- The exact stone load, crop tolerance, dockage and fuel math are engine-owned.
- Today stone removal is consumed by harvest dockage; a potato bruise/blight-quality effect should be shown only if the engine actually consumes persisted stone state. Do not promise a quality change the simulation does not model.
- The below-ceiling gate depends on a defined stone load; if the field has no stone data, the UI says "no stone survey" rather than implying a clean field.
- Working width, tractor requirement and throughput come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
