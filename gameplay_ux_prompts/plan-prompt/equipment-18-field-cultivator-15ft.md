# Field cultivator (15 ft) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-18-field-cultivator-15ft.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are setting the table for the seed. The cultivator knocks down clods, levels the seedbed, and flushes a wave of weeds right before planting. It is the quiet, satisfying step between "messy field" and "ready to plant".

## Goals

- Make seedbed preparation visible: after the pass, the field reads "Seedbed: good" instead of a vague counter.
- Teach the weed-flush timing: cultivate, let weeds germinate, then plant - or lose the advantage.
- Make depth and timing choices matter, with honest previews.
- Respect no-till fields and wet/frozen ground.
- Keep the implement's wear, service, breakdown, repair and lay-up in one asset page.
- Every pass traceable to field history and the next planting.

## Where it appears

- **Guided Farm:** a "Prepare seedbed" card before planting; a **Cultivation Planner** with depth and timing; a weed-flush tip card; a no-till refusal card.
- **Manual:** the cultivator in the machinery roster; a `till` work-order form with field, depth, passes, tractor and operator; repair and lay-up forms; field soil/weed panel.
- **AI cockpit:** a cultivation job view showing field, depth, acres, fuel, seedbed and weed result, and the planting consequence.

## Core loop

1. **Notice** - the field card says "Seedbed: rough - planting in 3 days" and "Weed flush due".
2. **Choose** - open the planner and confirm the field is not no-till and is trafficable.
3. **Adjust** - set depth and passes; the preview shows seedbed quality, weed flush, fuel and hours.
4. **Confirm** - review acres, cost and expected change, then run.
5. **See** - the seedbed meter improves, weed pressure resets to a flush window, and the planting card now reads "Ready".
6. **Continue** - wait for the flush, then plant; or do a second shallow pass.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease cultivator | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Cultivator card > Attach | 150 hp+ tractor | Attachment bound; 0.5 h charged |
| Cultivate | Field card, plan queue | Field, depth, passes, operator | Work order runs; diesel and hours charged; seedbed and weeds change |
| Service / repair | Cultivator card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Cultivator card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Cultivator | Private or auction | Proceeds or receivable |

## Screens and panels

- **Cultivation Planner:** field picker with seedbed, residue, weed pressure, moisture and no-till badges; depth slider; pass count; preview of seedbed quality, weed flush, hours, diesel and cost.
- **Seedbed meter:** a simple rough / fair / good / excellent scale with a one-line explanation.
- **Weed-flush card:** "Disturbance starts a flush. Weeds emerge in about N days; planting after that gets the benefit." with a "schedule planting" shortcut.
- **Cultivator asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 150 hp, 4.6 m width.
- **Records:** cultivation log by field.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, seedbed delta, weed-flush note, and warnings for wet/frozen/no-till.
- **After commitment:** field history updates; the planting card changes; a later planting sees the prepared seedbed.
- **Depth honesty:** a shallow pass produces a smaller seedbed improvement and a weaker flush.
- **Timing matters:** cultivating right before planting (no flush interval) shows a "weeds will compete" warning.
- **Wear:** a low-condition cultivator covers fewer acres in the preview and burns more fuel.

## Progression and unlocks

- Unlocks before the first planting; the first pass is guided with a recommended depth.
- Later unlocks: flush timing, pass count, no-till policy, service and repair.
- Knowledge cards: "The stale seedbed trick", "Depth vs fuel", "Don't cultivate what you can't plant".

## Failure and recovery

- **Underpowered tractor:** hp comparison and picker.
- **No-till field:** refusal with an alternative.
- **Wet or frozen field:** refusal with a next-window estimate.
- **Missing operator:** queue with an assignment shortcut.
- **Grounded or broken cultivator:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-tilled acres, no double fuel, no duplicate weed change.

## Workers and automation

- Cultivation is a crew duty with a tractor-operator requirement.
- The player can queue "cultivate then plant" as a sequence; the plan queue shows both steps and blocks planting if the pass is refused.
- The AI cockpit shows each pass and the planting consequence as linked steps.

## Accessibility and comfort

- Keyboard: sliders and steppers are arrow-key operable; preview precedes the primary action.
- Seedbed scale uses words plus a meter, not color alone.
- Reduced motion removes field-map animation.
- Units shown (ac, in/cm, h, L, hp, m); money with separators.
- The weed-flush tip is short, plain language with a link to the crop guide.

## Acceptance criteria

- [ ] A student can cultivate a field and see the seedbed and weed-flush change without reading JSON or a tool name.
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
