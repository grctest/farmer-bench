# Mechanical weeder - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-25-mechanical-weeder.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are starving the weed seedbank instead of spraying it. The field is just at the white-thread stage, the soil is dry enough, and you run the wide weeder through. It is slower and fussier than a sprayer, but every pass is a vote against resistance.

## Goals

- Make weed pressure and the seedbank visible, with a sense that you are playing a long game.
- Teach the timing window: weeds small enough to uproot, crop safe, soil dry enough.
- Make the mechanical-vs-chemical choice a real strategy with a resistance angle.
- Refuse the wrong field clearly: non-row crop, clean field, weeds too large.
- Keep the weeder's wear, service, breakdown, repair and lay-up in the same asset page.
- Every pass traceable to weed pressure and yield.

## Where it appears

- **Guided Farm:** a "Weed window" card with weed stage and a recommended pass; a **Weeding Planner**; a refusal card for clean fields or oversized weeds; a seedbank trend card.
- **Manual:** the weeder in the machinery roster; a `weed` work-order form with field, depth, tractor and operator; repair and lay-up forms; the field weed panel.
- **AI cockpit:** a weeding job view showing the model's field choice, weed stage, acres, fuel, weeds removed and the seedbank trend.

## Core loop

1. **Notice** - the field card shows "Weeds: seedling stage - window open" or "Weeds too large - mowing or spray needed".
2. **Choose** - open the planner and read the weed stage, crop safety and soil moisture.
3. **Adjust** - set depth if exposed; the preview shows weeds removed, crop safety, fuel, hours and cost.
4. **Confirm** - review the effect and run.
5. **See** - weed pressure falls, the seedbank trend ticks down, and the ledger posts.
6. **Continue** - schedule the next pass or switch strategy if the window closes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease weeder | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead |
| Attach | Weeder card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Weed | Field card, plan queue | Field, depth, operator | Work order runs; weeds removed; diesel and hours charged |
| Service / repair | Weeder card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Weeder card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Weeder | Private or auction | Proceeds or receivable |

- Depth is a bounded stepper (in/cm) with a default; the field picker shows weed stage and crop type and greys non-row crops with the reason on the row; the operator is a picker.

## Screens and panels

- **Weeding Planner:** field picker with weed pressure, weed stage, crop type, soil moisture and trafficability; depth control; preview of weeds removed, crop safety, fuel, hours and cost.
- **Weed stage strip:** a simple seedling / established / too-large scale with the crop-safe band marked.
- **Refusal card:** plain copy for a non-row crop ("This weeder works between rows; this crop is solid-seeded"), a clean field ("Weed pressure is below the threshold - save the pass"), or oversized weeds ("Too large to uproot - mow or spray first").
- **Seedbank trend:** a small multi-season line with the current pressure marker.
- **Weeder asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 6.1 m. If a row hoe is also owned, the compare explains the difference ("wider, faster, more expensive" vs "cheaper, row-specific").
- **Records:** weeding log by field.

## Feedback and consequences

- **Before commitment:** acres, hours, diesel, cost, weeds removed, crop safety, and a window warning.
- **After commitment:** weed pressure falls, the seedbank trend updates, and the log records the stage.
- **Clean field:** refusal or a small-effect warning; the pass is not silently wasted.
- **Oversized weeds:** refusal with "Mow or spray first" as the next action.
- **Crop safety:** a non-row crop is refused; a marginal stage shows a crop-injury warning before confirming.
- **Wear:** a low-condition weeder shows lower acres and a weaker weed reduction.
- **The deal before the trigger:** the preview shows acres, hours, litres, dollars, weeds removed and crop safety beside the weed-stage window, so the pass is judged against the window before confirm.
- **In-dialog receipt:** the result stage seals the pass and keeps the settled acres, fuel, hours, cost, weeds removed and the seedbank point with "Weed another field" and "Done".

## Progression and unlocks

- Unlocks with the first row crop and a weed-pressure event; the first pass is guided at the seedling stage.
- Later unlocks: timing judgment, mechanical-vs-chemical strategy, seedbank tracking, service and repair.
- Knowledge cards: "Weed seedbank 101", "Strike while they're small", "Resistance is a budget".

## Failure and recovery

- **Underpowered tractor / missing operator:** specific card and picker/assignment.
- **Wet or frozen field:** refusal with next window.
- **Non-row crop:** refusal with the alternative implement note.
- **Clean field:** warning/refusal with "save the pass".
- **Weeds too large:** refusal with mow/spray next step.
- **Grounded or broken weeder:** out-of-service card, ETA, repair.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-weeded acres, no double fuel, no duplicate weed change.

## Workers and automation

- Weeding is a crew duty with a tractor-operator requirement; the crew panel shows hours and skill.
- A weeding plan can be queued and delegated with a "only if stage is seedling" guard; the log records the stage for each pass.
- The AI cockpit shows each pass and the seedbank trend, so a model's long-game strategy is visible.

## Accessibility and comfort

- Keyboard: the planner is fully operable; the primary action follows the preview.
- Weed stage uses words plus a scale, not color alone.
- Refusals are short sentences with a next action, not codes.
- Reduced motion removes field animation.
- Units shown (ac, h, L, hp, m); the seedbank trend has a text summary.
- Tables have headers and readable row heights.
- At 360 px the weed-stage strip, field picker and preview stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The weed-stage strip announces the stage and the crop-safe band as text, and "Weed" matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a row crop with weeds and knows weeds compete with the crop.
- **Likely misconception:** the weeder can run any field at any time. It needs a row crop, a real weed pressure and seedling-stage weeds - a clean field wastes the pass and oversized weeds cannot be uprooted.
- **First success:** run the guided seedling-stage pass and see weed pressure fall and the seedbank trend tick down.
- **Teaching order:** the weed stage window, crop safety, the clean-field and oversized-weed refusals, mechanical vs chemical strategy, then the seedbank.
- **Safe practice:** a rejected pass does not double-weed or double-charge, and a marginal stage shows a crop-injury warning before confirming.

## Usability risks

- **Weeding a clean field** - prevention: "Weed pressure is below the threshold - save the pass"; recovery: the pass is skipped and nothing is spent.
- **Weeding weeds too large** - prevention: "Too large to uproot - mow or spray first"; recovery: the next-step action is in the refusal.
- **Running a non-row crop** - prevention: "This weeder works between rows; this crop is solid-seeded"; recovery: the alternative implement is named.
- **Injuring the crop at a marginal stage** - prevention: an injury warning before confirm; recovery: the log records the stage and any injury.
- **A field greyed out with no reason** - prevention: disabled fields say why ("solid-seeded crop", "weeds too large", "below threshold"); recovery: the row offers the next implement or the mow/spray step.
- **A missing weed-pressure reading read as clean** - prevention: an unsurveyed field shows "not surveyed", not zero weeds; recovery: survey before planning.
- **The seedbank trend implying more certainty than it has** - prevention: the trend is labelled historical with the current point marked as this season; recovery: the text summary states the direction and the data behind it.

## Emotional experience and pacing

- **Before:** quiet strategic intent - you are playing a long game against the seedbank.
- **During:** attentive timing work.
- **After:** satisfaction from weeds down and a seedbank trend moving the right way.
- **Peak and ending:** the seedbank trend ticking down is the peak; the next-pass schedule is the ending. Remove the frustration of a wasted pass.

## Juice and feedback moments

- **Weeding pass** (level 2): weed clumps vanish from the field map and the pressure bar falls; reduced motion: instant clear; sound: tines rustle, opt-in.
- **Seedbank trend** (level 1): the multi-season line adds a new point; reduced motion: same; sound: none.
- **Refusal card** (level 1): a plain sentence plus the next action; reduced motion: same; sound: none.
- **Window warning** (level 1): the weed stage strip marks the crop-safe band; reduced motion: same; sound: none.

## Open questions

- Do students actually think about the seedbank, or does it need a visible consequence each season?
- How should the game compare mechanical weeding with spraying without preaching?
- Is the wide weeder ever the right choice over a row hoe for a small farm?

## Acceptance criteria

- [ ] A student can run a weeding pass and see the weed reduction without reading JSON or a tool name.
- [ ] The weed-stage window is visible before confirming.
- [ ] A non-row crop, a clean field and oversized weeds each get a plain refusal and a next step.
- [ ] Crop-injury risk is warned when the stage is marginal.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The weeding log and seedbank trend persist and are inspectable.
- [ ] Retrying a rejected pass does not double-charge or double-weed.
- [ ] No raw tool name, JSON or id appears on the weeding surface; the weed stage is words plus a scale, and refusals are sentences with a next action.
- [ ] An unsurveyed field shows "not surveyed", never an implied clean field.
- [ ] The seedbank trend is labelled historical and has a text summary for screen readers.
- [ ] The deal (acres, hours, litres, dollars, weeds removed, crop safety) is visible before Weed, and the receipt keeps the settled result and seedbank point.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the clean-field skip (nothing is spent when the pass is skipped).

## Core dependencies (out of scope)

- The exact weed pressure, seedbank, crop-injury and yield math, fuel burn and weed growth are engine-owned.
- Whether herbicide-resistance state is persisted is engine-dependent; the UI may show the strategic framing but must not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
