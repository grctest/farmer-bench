# Field cultivator (15 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-18-field-cultivator-15ft.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the cultivator runs through the same Guided till chore, but seedbed quality and weed-flush timing have no UI, and the planting card does not reflect the prepared seedbed.

## What the prompt asks for

- Make seedbed preparation visible: after the pass the field reads "Seedbed: good" instead of a vague counter.
- Teach weed-flush timing: cultivate, let weeds germinate, then plant - or lose the advantage.
- Make depth and timing choices matter with honest previews.
- Respect no-till fields and wet/frozen ground.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every pass traceable to field history and the next planting.
- Provide a Cultivation Planner, seedbed meter, weed-flush card, cultivator asset page, shop compare and cultivation log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run a cultivation pass | yes | yes | no | "Prep a field (till)" maps to `start_work_order operation=till` (`action-catalog.ts:53-62`) |
| See seedbed quality | no | no | no | No seedbed projection is rendered; field tiles show crop/stage/acres only (`view-model.ts:72`) |
| Weed-flush timing guidance | no | no | no | No flush window or planting-order hint exists |
| Depth / passes with honest preview | partial | partial | no | Schema-derived inputs (`action-catalog.ts:544-561`); preview is generic (`preview-results.tsx:12-58`) |
| No-till refusal with alternative | no | partial | no | Engine refusal only; no card |
| Wet/frozen refusal with next window | no | partial | no | Engine refusal only; trafficability not shown pre-submit |
| Planting card reflects prepared seedbed | no | no | no | Plant form is independent of prior tillage state |
| Condition / service / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`); no asset page |
| Cultivation log by field | partial | partial | no | Local journal and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No seedbed meter.** Seedbed quality is not exposed as rough / fair / good / excellent with a one-line explanation.
- **No weed-flush card.** There is no "disturbance starts a flush" explanation, no emergence estimate and no "schedule planting" shortcut.
- **The planting card ignores the pass.** The player cannot see the cultivation benefit when planting later.
- **Depth honesty is absent.** A shallow pass's smaller seedbed improvement and weaker flush are not shown.
- **Timing is not warned.** Cultivating immediately before planting produces no "weeds will compete" note.
- **No-till and wet/frozen refusals are codes,** not pre-emptive cards.
- **Wear is invisible.** Lower acres and higher fuel for a worn cultivator never reach the preview.
- **No asset page or shop compare** (150 hp, 4.6 m).

## Proposed UX

- **Cultivation Planner** from a field's Prepare chip: field picker with seedbed, residue, weed pressure, moisture and no-till badges; depth slider; pass count; preview of seedbed quality, weed flush, hours, diesel and cost.
- **Seedbed meter:** a rough / fair / good / excellent scale with one-line explanation.
- **Weed-flush card:** "Disturbance starts a flush. Weeds emerge in about N days; planting after that gets the benefit." with a "schedule planting" shortcut.
- **Cultivator asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 150 hp, 4.6 m.
- **Primary flow:** field card "Seedbed: rough - planting in 3 days · weed flush due" -> planner -> depth/passes -> preview -> Cultivate -> seedbed meter improves and the flush window resets -> plant card reads "Ready".

## Data and server needs

- Surface seedbed quality, weed pressure, residue and trafficability from the field observation in `TurnContext` (much of it already rides in `context.fields`; `view-model.ts` drops it).
- Add a weed-flush window to the field state and the planting form ("plant after N days for the flush benefit").
- Return typed `start_work_order` preview details: seedbed delta, flush window, hours, diesel, cost, and wet/frozen/no-till verdicts.
- Include completed cultivation passes in records (`observe-views.ts:3188` filters to non-terminal work orders).
- Expose machine condition/hours and catalog widths in the asset page and shop card.

## Accessibility

- Sliders and steppers are arrow-key operable; the preview precedes the primary action.
- The seedbed scale uses words plus a meter, not colour alone.
- Reduced motion removes field-map animation.
- Units are shown (ac, in/cm, h, L, hp, m); money uses separators.
- The weed-flush tip is short plain language with a link to the crop guide.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A no-till field is refused with a reason and alternative.
- [ ] Wet or frozen ground is refused.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] The next planting card reflects the prepared seedbed.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The cultivation log persists and is inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-till.

## Core dependencies (out of scope)

- The exact seedbed-quality, weed-flush, residue and yield math, fuel burn and crop response are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth or tyre calibration exists only if the engine consumes it; do not show a dead calibration control.
- Repair quotes, downtime and auction economics are engine numbers.
