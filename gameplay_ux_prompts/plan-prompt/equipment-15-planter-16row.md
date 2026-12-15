# 16-row planter - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-15-planter-16row.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are running the big acreage now. The 16-row planter eats ground twice as fast, and every hour the window stays open is worth more. You feel the leverage - and the exposure: one breakdown late in the window, and a lot of unplanted acres.

## Goals

- Make scale tangible: 9 ac/h is a different game from 5 ac/h, and the UI should show acres covered per day and window days saved.
- Make the 21-day lead and T2 requirement a real planning constraint with a clear delivery tracker.
- Make the risk of a wide, fast implement visible: a breakdown late in the window strands more acres.
- Keep calibration, tractor matching, seed supply and trafficability as first-class checks.
- Show the per-acre economics that justify the bigger machine: cost per acre, window risk, expected return.
- Every pass traceable to stands across the full 12.2 m swath.

## Where it appears

- **Guided Farm:** a "Big window" card when more acres are ready than the window can comfortably cover; a Planting Wizard scaled for multi-field runs; a "Breakdown exposure" warning when the planter is near service or low condition; a stand-check card.
- **Manual:** the T2 planter in the machinery roster with the tier badge; `plant` work-order form; calibration; factory options; tractor matching (150 hp); repair and lay-up forms.
- **AI cockpit:** a multi-field planting job view with acres per day, window countdown, downtime events, stands achieved and cost per acre - ideal for comparing a careful model against a greedy one.

## Core loop

1. **Notice** - the plan queue shows several fields ready and "Window closes in 8 days; 16-row can cover 72 ac/day".
2. **Choose** - select a field or a block, confirm the T2 planter is delivered, read the tractor and seed checks.
3. **Adjust** - set population and depth; decide whether to push through a marginal day or wait.
4. **Confirm** - preview acres, seed, hours, diesel, cost, expected stand, and a risk note for breakdown exposure.
5. **See** - acres complete, the window shrinks, and the stand check follows emergence.
6. **Continue** - service the planter before the next block, or switch to another field.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease 16-row | Shop > Machinery | New, used or lease | Cash or lease posts; 21-day delivery tracked |
| Track delivery | Holdings > Planter card | - | Countdown and expected date |
| Attach | Planter card > Attach | 150 hp+ tractor | Attachment bound; 0.5 h charged |
| Plant block | Plan queue, field card | Fields, crop, seed, population, depth, options | Work order(s) run; seed and hours debited; stands created |
| Calibrate | Planter card > Maintenance | Calibration | 1 h; error cleared |
| Add factory option | Planter detail > Options | No-till coulter, precision seed meter | Cost and weight added |
| Service / repair | Planter card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Planter card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Planter | Private or auction | Proceeds or receivable |

- Control specificity: block order is a list with move-up/down buttons as well as drag; population and depth are bounded steppers defaulted per crop with the per-field split shown; the tractor picker filters to 150 hp+ and each field row shows seed on hand.

## Screens and panels

- **Multi-field planting board:** a list of ready fields with acres, window days left, trafficability and a "plant next" order the player can drag.
- **Coverage forecast:** acres per day at 9 ac/h, adjusted by condition and weather, versus remaining acres and remaining window days - a simple "on pace / behind / ahead" verdict.
- **Risk card:** "Breakdown risk: elevated - condition 52, service due in 6 h. A 4-day repair now would strand ~36 ac."
- **Planting Wizard:** same controls as the 8-row but with a block total and per-field split.
- **Stand check:** per-field emerged population across the swath, with a zone map for headland versus middle.
- **Shop compare card:** new / used / lease, 21-day lead, T2 badge, 150 hp, 12.2 m, 9 ac/h.
- **Records:** block-level planting log and outcome.

## Feedback and consequences

- **Before commitment:** acres, seed, hours, diesel, cost, expected stand, window days consumed, and the breakdown-exposure note.
- **After commitment:** each field's acres and stand forecast update; the window countdown shrinks; the ledger posts.
- **Scale is visible:** the coverage forecast compares the 16-row plan against the 8-row alternative ("you save 2 days of window").
- **T2 gate:** if the player is not qualified, the shop card explains the requirement and what unlocks it instead of disabling silently.
- **Delayed delivery:** the window card warns when the lead time will eat the window, with the contractor or 8-row alternative.
- **Uncalibrated:** population error is applied across every acre the big planter covers, and the stand check says so.
- **Deal before commitment:** the block preview totals acres, seed, hours, diesel, cost, expected stand and window days consumed, with the coverage verdict and breakdown-exposure note beside it; acres/day is labelled with its condition and weather assumptions.
- **Receipt in the dialog:** the block ends on a receipt that lists each field's acres and stand, the window days left, and any field that stopped with its reason - plus a "Continue the block" action.

## Progression and unlocks

- Appears at a larger acreage or after the first successful season with the 8-row; the T2 tier is a visible milestone.
- Later unlocks: multi-field block planning, coverage forecasting, risk-aware scheduling, precision options.
- Knowledge cards: "When a wider planter pays", "Window math", "The cost of a breakdown mid-window".

## Failure and recovery

- **T2 gating denial:** plain explanation and the requirement, not a raw code.
- **Underpowered tractor:** "Needs 150 hp; this tractor has 120" with a picker.
- **Untrafficable / frozen field:** field skipped in the block with a reason; the rest continues.
- **Seed shortage mid-block:** the current field stops, the queue offers "buy seed" and the remaining fields wait.
- **Breakdown mid-window:** downtime card with acres stranded, repair options and a contractor fallback.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-planted acres, no double seed, no double charge.

## Workers and automation

- The 16-row needs a skilled operator; the crew panel shows qualification and fatigue/hours.
- A block plan can be delegated, with a policy for "stop if breakdown" or "continue with contractor". Every automatic decision is logged.
- The AI cockpit is the primary review surface for a delegated block: per-field steps, downtime, contractor handoffs and stands.

## Accessibility and comfort

- Keyboard: the block board supports reordering with move-up/down; the wizard's primary action is one button after the preview.
- Coverage verdict uses words plus icons, not color alone.
- Reduced motion disables map sweep and chart tweening.
- Long block tables are real tables with sticky headers and readable row heights.
- Units always shown (ac, ac/h, hp, m, days); money uses thousands separators.
- Keyboard: the block board reorders with move-up/down buttons as well as drag, Tab runs board, wizard fields, preview, Plant; Escape closes the wizard with a discard guard and returns focus to the block row it came from.
- At 360 px the block board and coverage forecast stack without horizontal overflow; 44 px targets on reorder buttons and Plant; axe clean for serious/critical violations with the wizard open; the coverage verdict is spoken as words, not only as an icon.

## Player mental model and learnability

- **Prerequisites:** the student has planted with the 8-row or understands window, population, depth and calibration.
- **Likely misconception:** twice the width means twice the safety. At 9 ac/h a breakdown strands more acres, and the 21-day lead can land the planter after the window opens, so coverage and risk must be read before the block.
- **First success:** run a two-field block on pace, with the coverage forecast reading "ahead" and every stand inspectable per zone.
- **Teaching order:** the T2 requirement and lead, the coverage forecast, block ordering, breakdown exposure, then cost per acre.
- **Safe practice:** the block plan preview can be reordered before running, and a rejected pass does not double-plant or double-charge.

## Usability risks

- **Starting the block with the planter near service** - prevention: the breakdown-exposure warning shows condition, service hours and stranded acres; recovery: service first, or set the block policy to "continue with contractor".
- **Misreading coverage as guaranteed** - prevention: the forecast shows its assumptions (9 ac/h adjusted by condition and weather); recovery: the post-season log shows actual acres/day.
- **Hitting the T2 gate at the shop** - prevention: the shop card explains the requirement instead of disabling silently; recovery: it names what unlocks T2.
- **Losing seed mid-block** - prevention: the block preview shows seed on hand per field; recovery: the current field stops, the queue offers "buy seed", and the remaining fields wait.
- **Treating 72 ac/day as the same economics as the 8-row** - prevention: the compare shows cost per acre and window days saved; recovery: the records compare both machines.
- **A coverage forecast read as settled pace** - prevention: the verdict is labelled with its assumptions and a range ("on pace, ±1 day"), not a single number; recovery: the post-season log shows actual acres/day and the board re-plans from it.
- **A T2 gate that silently disables the shop card** - prevention: the card stays visible with the requirement and what unlocks it; recovery: the requirement links to the qualifying path.
- **Losing track of a skipped field** - prevention: an untrafficable field stays in the block marked skipped with its reason, not dropped; recovery: it moves to the end of the queue with the next-window estimate.

## Emotional experience and pacing

- **Before:** ambition and pressure - a lot of ground, a closing window.
- **During:** momentum at scale, with an undercurrent of risk.
- **After:** exhale if the block finishes; a clear stranded-acres story if it does not.
- **Peak and ending:** the coverage verdict flipping to "ahead" is the peak; the per-zone stand check is the ending. Remove the panic of a breakdown with no plan.

## Juice and feedback moments

- **Block starts** (level 2): the multi-field board collapses into a running queue and the window countdown ticks; reduced motion: static queue; sound: confirm, opt-in.
- **Coverage verdict flips** (level 2): "behind" to "ahead" with the acres/day figure; reduced motion: instant text; sound: none.
- **Breakdown warning** (level 1): the risk card shows stranded acres in amber; reduced motion: same; sound: none.
- **Stand check per zone** (level 2): the swath map compares headland to middle; reduced motion: table of zone values; sound: none.

## Open questions

- Is the 16-row worth its cost in a normal student season, or only in a bad-weather year?
- Do students plan block order by window days left or by field proximity, and which should the board default to?
- Should a mid-window breakdown default to repair, contractor or abandoning the remaining block?

## Acceptance criteria

- [ ] A student can plan and run a multi-field block without reading JSON or a tool name.
- [ ] The 21-day lead is visible before purchase and tracked after.
- [ ] The coverage forecast shows whether the player is on pace for the window.
- [ ] A mid-window breakdown shows stranded acres and at least one recovery path.
- [ ] T2 gating is explained in plain language.
- [ ] Stands are inspectable per field and per zone after planting.
- [ ] The preview always shows seed, hours, diesel, cost and expected stand.
- [ ] Retrying a rejected pass does not double-plant or double-charge.
- [ ] No raw tool name, JSON or field id appears on the board or in the wizard; fields, tractor and seed are named pickers.
- [ ] Population and depth are bounded, unit-labelled and defaulted, with the per-field split shown before Plant.
- [ ] The coverage verdict is labelled with its assumptions, and the block preview shows acres, seed, hours, diesel, cost, stand and window days consumed before commitment.
- [ ] A skipped field stays visible with its reason, and the block ends in a per-field receipt.
- [ ] At 360 px the block board has no horizontal overflow and axe is clean with the wizard open.

## Core dependencies (out of scope)

- The exact emergence, population-error, compaction and crop-yield math are engine-owned.
- Working width, field capacity, horsepower requirement and T2 gating come from the catalog and engine; the UI must not invent or round them silently.
- Calibration kinds and intervals are engine-owned; hide controls that are not live.
- Repair quotes, downtime, contractor rates and auction economics are engine numbers.
