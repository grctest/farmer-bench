# Seasonal predation farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/30-seasonal-predation-farmer.md`. Focus: the Guided Farm experience of predator season - reading the calendar and the risk band, sheltering stock, and accounting for what the night took.

## Player fantasy

Something is out there and the calendar says it is in season. You want to feel like the steward of a guarded herd: know the predator band, see where the exposure is, close the barn, and when something is lost, know exactly what got in and why.

## Goals

- **See the seasonal risk**: the calendar day and season, the predator band, herd exposure and housing/hygiene status on one card.
- **Understand the band**: the risk comes from seeded seasonal bands and predator profiles, shown as named levels with the animals most exposed.
- **React to introductions**: a fox raid or wildlife introduction is a visible event that changes the risk, not a hidden modifier.
- **Guard with real actions**: night shelter and barn hygiene are real work orders that change exposure, with cost and duration shown.
- **Attribute every loss**: nightly predation and disease losses are named by cause, with the event that drove them.
- **Learn the pattern**: the year recap shows losses against the calendar bands so next season is planned.

## Where it appears

- **Guided Farm:** the Animals desk predation card, the Housing panel, the Hygiene row, the Calendar strip, Predation event cards, and the season recap.
- **Manual:** the predation, housing and hygiene forms with herd and barn pickers - brief.
- **AI cockpit:** the herd view with risk band, exposure and actions taken, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the predator band for the season and the herd's exposure on the predation card.
2. **Choose** to shelter the herd, clean the barn, reinforce a fence, or accept the risk.
3. **Confirm** after a preview of cost, exposure change and duration.
4. **See** the settled result next morning: losses by cause and the updated exposure.
5. **Plan** the next band from the journal and the calendar.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the band | Predation card | - | Season, predator band, herd exposure, housing and hygiene status |
| Shelter at night | Housing panel > Night shelter | Herd, barn | Exposure falls for the nights selected; cost previewed |
| Clean the barn | Housing panel > Clean | Barn, crew | Hygiene raised; disease exposure falls |
| Reinforce | Predation card > Fence | Paddock, fence type | Raid risk reduced; cost and build time shown |
| Answer an event | Predation event card | Choice | Guard, move or accept; the choice is journaled |
| Review the year | Season recap > Predation | - | Losses by cause against the calendar bands |

- Night shelter takes herd and barn pickers with the nights and nightly cost previewed; a barn at capacity appears disabled with its free spaces stated, and fence work takes a paddock picker and a fence-type select with cost and build days.
- The event answer is a choice list (guard, move, accept) that shows the exposure after each choice, not a bare button.

## Screens and panels

- **Predation card:** season and day, a predator band gauge with named levels, herd exposure in words, and the night-shelter status.
- **Housing panel:** barns with capacity, current occupants, shelter quality and hygiene band.
- **Hygiene row:** current band, what moved it, and the cleaning action with cost.
- **Introduction event card:** what arrived (fox raid, wildlife), when, the multiplier it applied, and which herds it touches.
- **Nightly loss list:** each morning, animals lost by cause with the event that drove it.
- **Calendar strip:** the year with band changes marked and the next high-risk window.
- **Empty state:** "Quiet season so far. The predation card rises as the band changes."

## Feedback and consequences

- **Before commitment**: the band, the exposure, the shelter cost and duration, and the expected exposure after the action.
- **After commitment**: journal lines naming the night, the cause, the herd and the settled loss or protection; cash deltas for work orders.
- **Warnings**: a band rising, an introduction event, a herd unsheltered in a high band, and hygiene falling.
- **Never hide**: a loss's cause, the event multiplier, or the fact that shelter has a nightly cost.
- **Receipt:** a shelter receipt shows the nights covered, the cost and the exposure before → after; a fence receipt shows the build days and the risk that remains until it completes; every morning loss line names its cause and the event behind it.
- **The deal before commitment:** the shelter confirm repeats the nightly cost and the number of nights before booking, and the fence preview states that the raid risk stays until the build finishes.

## Progression and unlocks

- **New player:** one herd, the band gauge and night shelter through a low-risk season.
- **Mid game:** introductions, fencing and hygiene under a rising band.
- **Later:** multi-herd exposure across a full year and the recap comparing guarded and unguarded nights.

## Failure and recovery

- "The barn is full: no space for this herd tonight." -> the panel lists herds and offers to move one, with its exposure shown.
- "The fence work will take two days. The raid risk stays until then." -> the card states the risk and offers night shelter meanwhile.
- "This herd has no night shelter assigned. Losses last night were attributed to that." -> the assign action is one click away.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Night penning, fence work and barn cleaning are work orders with a crew and a phase; the predation card shows which nights are covered and which are not.
- If a crew is short, the card says which nights will be unsheltered before they happen.

## Accessibility and comfort

- Keyboard path: predation card -> housing panel -> shelter dialog -> confirm; focus returns to the gauge.
- The band and exposure use named levels and icons, not only amber or red.
- Animals, cost and loss counts with tabular figures; forecasts are labeled.
- Reduced motion: the gauge snaps to its level; moving shadows and eyes in the dark are decorative and can be off.
- Plain words: "predator band", "exposure", "introduction" and "hygiene band" are explained once.
- At 360 px the predation card, housing panel and shelter dialog stack in one column with no horizontal overflow; Shelter, Clean and Fence are 44 px targets.
- Axe clean on the Animals desk with the shelter dialog open; the band gauge's accessible name includes its level word, not only the gauge shape.

## Player mental model and learnability

- **Prerequisites:** predators are more active in some seasons, shelter protects animals, and disease spreads in dirty housing.
- **Likely misconception:** that the risk is random - students will miss that it follows seeded bands and introductions. The calendar strip and event cards exist to show the pattern.
- **First success:** sheltering a herd before a high-band night and seeing zero losses in the morning.
- **Teaching order:** band -> exposure -> shelter -> hygiene -> introductions -> losses, by doing through one season.
- **Safe practice:** Practice mode with a small herd; shelter is a nightly choice and fencing can be previewed.

## Usability risks

- **Two risk projections disagree on screen** - prevention: one published risk figure per screen with a source label; recovery: the detail explains any difference between the summary and the herd view.
- **A loss is unattributed** - prevention: every morning loss names its cause and event; recovery: the history links to the night's record.
- **Shelter is assumed to be permanent** - prevention: nightly duration and cost in the confirmation; recovery: the card shows the nights covered.
- **The band is read as certain** - prevention: the band is a seasonal likelihood, labeled as such; recovery: the calendar shows the seeded pattern and the actual outcomes so far.
- **A full barn is disabled with no reason** - prevention: it shows "full - 0 of 12 spaces" and lists who occupies it; recovery: the dialog offers to move a herd, with its exposure shown.
- **Shelter is booked for nights no crew covers** - prevention: crew coverage per night is shown before the booking; recovery: uncovered nights offer night-pen work or a reschedule.

## Emotional experience and pacing

- **Before:** watchful - the season is turning.
- **During:** protective tension on high-band nights, then a check in the morning.
- **After:** relief when the herd is safe, and a sober attribution when it is not.
- **Peak and ending:** the peak is the first high-band night held without loss; the ending is the year recap. Remove jump-scare: the risk is forecast, not ambush.

## Juice and feedback moments

- **Band rises** (level 1): the gauge steps up with the named level and the next window marked; reduced motion: level changes in place; sound: none.
- **Night shelter holds** (level 2): the morning card reads "no losses" and the exposure value settles; reduced motion: static card; sound: a soft morning bird, opt-in.
- **Introduction event** (level 2): the event card slides in with the cause and the affected herds, once; reduced motion: static card; sound: one low alert note, opt-in.
- **Year recap** (level 3): losses by cause count up against the calendar bands, once; reduced motion: static recap; sound: a quiet, grounded tone, opt-in.

## Open questions

- Should the predator band be shown as a single gauge or per species?
- How much of the loss should be explained the next morning versus at the recap?
- Is fencing better taught as a long-term investment or a nightly stopgap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The predation card shows the season, band, exposure and shelter status together.
- [ ] An introduction event names its multiplier and the herds it affects.
- [ ] Night shelter shows cost and duration and changes the exposure value.
- [ ] Every morning loss names its cause and the event behind it.
- [ ] The recap compares losses against the calendar bands.
- [ ] Herd, barn, paddock and fence type are pickers; shelter nights and cost are bounded and shown before booking.
- [ ] A full or unavailable barn is disabled with its reason and occupants listed.
- [ ] Night shelter's receipt shows nights covered, cost and exposure before → after, and every morning loss names its cause.
- [ ] The predation card at 360 px has no horizontal overflow, and shelter, clean and fence are 44 px targets.
- [ ] Axe reports no serious or critical violations with the shelter dialog open.

## Core dependencies (out of scope)

- Predation risk, predator profiles, the introduction multiplier, hygiene and nightly loss settlement are engine behavior; the UI displays them.
- The nightly herd pass owns losses and injuries; the UI attributes and reports them.
- The seeded seasonal bands come from the engine's calendar; the UI shows them as likelihoods.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
