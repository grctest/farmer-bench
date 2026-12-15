# Yard-runoff ditch-contamination farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md`. Focus: the Guided Farm experience of rain routing yard effluent toward the ditch and the neighbour complaint that can follow.

## Player fantasy

The rain comes, and the yard you have been meaning to fix sends a brown ribbon down the slope toward the ditch. You want to feel the cause-and-effect of your own yard: the puddle by the stack, the ditch carrying what you spilled, and the neighbour who notices. The fantasy is stewardship under observation - seeing where water will go before it goes, containing it in time, and protecting both the stream and your standing in the community.

## Goals

- **Show the route:** containment state, ditch proximity and the last rain event, with a simple picture of where water from the yard will go.
- **Turn rain into a share:** the conveyance share computed from rain and containment state, not a hidden flag, shown as a readable percentage.
- **Carry it to a consequence:** a contamination event or a neighbour complaint that follows from the share, names the yard, and offers a specific enabling action.
- **Make containment the lever:** a contained yard routes nothing; an uncontained one routes more the harder it rains, and the player can see the difference.
- **Teach standing as a resource:** community standing moves with the complaint, and the season shows what a wet year cost a contained yard versus an uncontained one.

## Where it appears

- **Guided Farm:** the Yard card on the Livestock or Water desk (containment, ditch distance, last rain, routed share), the Containment action, the Complaint notice in the inbox, and the Community standing tile.
- **Manual:** the water-operations and manure-storage tool forms, the yard detail (area, slope, containment, ditch setback) and the complaint record.
- **AI cockpit:** the job view lists the Night drainage pass, the yard routing decision, the share computed, the notice emitted, any complaint posted, and refused calls with their codes.

## Core loop

1. **Notice** the Yard card before rain: containment is off or partial, the ditch is close, and the forecast band is wide.
2. **Choose** to contain the yard, move the stack, or accept the risk for now.
3. **Confirm** the containment work with its cost, hours and the share it should reduce - labelled as an estimate.
4. **See** the Night post after the rain: the routed share, the notice, and any complaint with its standing hit.
5. **Plan** the repair of the ditch side, the buffer, and the next wet spell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the yard | Yard card | Yard picker | Containment state, ditch distance, last rain mm, routed share %, sediment estimate |
| Contain the yard | Yard card > Contain | Yard, method | A work order with cost and hours, and the containment state change on completion |
| Move a stack | Yard card > Move | Stack, destination | New location, setback check, and the routing risk reduced or changed |
| Report or review a complaint | Inbox > Complaint | - | The event, the yard, the rain, the share at the time and the standing effect |
| Check the ditch | Ditch detail | Ditch id | Conveyance share, sediment loss, and which yards drain to it |
| Review the season | Community tile > Season | - | Complaints, standing over time, and containment spend against avoided events |

- Yard, stack and ditch are pickers over what the farm already knows (`North yard · 0.4 ha · 60 m to ditch`, stacks by location, `Ditch D-1 · drains 2 yards`), with the yard the card was opened from preselected; the ditch is never typed as an id.
- Containment methods come from a short priced list showing cost, crew hours and the estimated share after on each option; the stack destination picker computes the setback distance beside each choice and defaults to the first legal spot.

## Screens and panels

- **Yard card:** containment as a word plus icon ("Uncontained", "Partial berm", "Contained"), ditch distance in metres against the setback, last rain in mm and days ago, and the routed share as a percentage with an estimate label.
- **Route sketch:** a small top-down picture of yard, slope arrow, ditch and stream, with the water path drawn when the share is above zero and a caption "about 34% of yard runoff reaches the ditch in a 20 mm rain".
- **Containment dialog:** the method, the cost, the crew hours, and the expected share after - a range, not a promise.
- **Complaint notice:** "A neighbour complained after Tuesday's rain. Yard runoff reached the ditch. Community standing -6."
- **Empty state:** "No complaints this season. An uncontained yard near a ditch is the risk to watch."

## Feedback and consequences

- **Before commitment:** the current share, the estimated share after containment, the cost and the standing at risk. Forecast rain is a band, never a single certain number.
- **After commitment:** the containment state, the Night share, the notice and any complaint; the journal links to the yard and the ditch.
- **Warnings:** heavy rain forecast with an uncontained yard, a stack within the setback, and standing falling.
- **Never hide:** that the share is a model estimate from rain and containment, that the complaint follows the computed share, and that manure-application setbacks are a different rule from yard runoff setbacks - the card says which applies.
- **Receipt:** containment and stack moves end on an in-dialog receipt - the state after, the cost posted, the crew hours used and the share the next rain will route - with "Do another" keeping the yard selected.
- **The deal before commitment:** the containment dialog shows the cost, the hours, the share now against the estimated share after (a range) and the standing at risk before the order is placed; the forecast it is bought against is shown as a band, not a point.

## Progression and unlocks

- **New player:** one yard, a simple contain/leave choice, and the first gentle rain.
- **Mid game:** partial containment, stack placement, the ditch detail and the standing tile.
- **Later:** multiple yards and ditches, the stream setback classes, and the season comparison of contained versus not.

## Failure and recovery

- "The manure stack is inside the water setback. Move it or add containment." -> The card shows the distance and the required setback.
- "Containment needs 4 crew hours. Today has 2 available." -> The queue shows the work waiting with the crew gap.
- "A complaint was filed: yard runoff reached the ditch on a 31 mm rain day." -> The complaint links to the containment action.
- "No complaint was filed this rain: the routed share stayed below the trigger." -> The card shows the share and the trigger, so the silence is explained.
- Every refusal stays in the journal with the numbers and the next valid action.

## Workers and automation

- Containment and stack moves are work orders with crew, hours and a machine if needed; the queue shows them and what they wait on.
- Automation may flag the yard ahead of forecast rain, but any automatic containment dispatch appears in the queue with its cost before it runs.

## Accessibility and comfort

- Keyboard path: Yard card -> Contain -> confirm, focus restored.
- Containment state, share and standing are text plus icon plus colour; the route sketch has a text caption for every drawing.
- Units: metres for distance, mm for rain, % for the share, and standing as a number with a scale.
- Reduced motion: the route sketch is static and the share snaps to its value.
- "Conveyance", "setback" and "standing" are explained once in plain language.
- The Yard card, route sketch and containment dialog reflow to one column at 360 px with no horizontal scroll, and the contain and move chips keep 44 px touch targets.
- Axe serious/critical clean on the Livestock desk with the containment dialog open; the visible label is the accessible name ("Contain the yard"), and the share's estimate status is in the text, not only in its colour.

## Player mental model and learnability

- **Prerequisites:** the student knows rain runs downhill and that animal waste can pollute water.
- **Likely misconception:** "Containment is a one-time build and then it is fine" or "the neighbour complaint is random". The correction: containment state drives the share every rain, and the complaint follows the share - the card shows both the lever and the result.
- **First success:** containing the yard before a forecast rain and seeing the routed share fall to zero and no complaint.
- **Teaching order:** yard -> ditch -> rain -> share -> containment -> complaint -> standing.
- **Safe practice:** practice mode with a light rain and a tolerant neighbour, where a complaint teaches without a lasting penalty.

## Usability risks

- **The complaint looks random** - prevention: the notice shows the rain, the share and the yard; recovery: the season view lines up rains, shares and complaints.
- **Setback rules are confused** - prevention: the card labels whether the distance is a yard-runoff setback or a manure-application setback and links to each rule; recovery: the stack move preview checks the right one.
- **Trust risk: the routed share is read as measured** - prevention: label it a modeled estimate with its inputs (rain, containment, yard area); recovery: the ditch detail shows the sediment that is actually settled.
- **Containment is assumed to be permanent** - prevention: show condition and maintenance on the contained state; recovery: a failed berm appears as a work order.
- **A "Contain" button disabled with no visible reason** - prevention: when crew hours or cash are short the button stays visible with the gap on its face ("needs 4 crew hours, 2 available today") and the default option is affordable; recovery: the queue shows the waiting order and the crew it needs.
- **A missing routed share read as 0%** - prevention: before the first rain the card says "not yet routed - no rain recorded", distinctly from a settled 0%; recovery: the last rain event and its share stay on the card.

## Emotional experience and pacing

- **Before:** a mild worry as the sky darkens over an unfinished yard.
- **During:** purposeful effort - deciding where to put the stack, ordering the berm.
- **After:** the quiet pride of a clean ditch after rain, or the social sting of a complaint - both should feel earned.
- **Peak and ending:** the peak is a heavy rain with a contained yard and no complaint; the ending is the season standing tile. Remove shame spirals and random-feeling blame.

## Juice and feedback moments

- **Containment completes** (level 2): the yard sketch redraws with the berm and the path arrow disappears; reduced motion: static sketch; sound: a short gravel scrape, opt-in.
- **Heavy rain on an uncontained yard** (level 2): the route path thickens and the share number climbs; reduced motion: number only; sound: rain bed, opt-in.
- **Complaint posted** (level 2): a calm amber inbox card with the yard, rain and standing change; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Is the routed share best taught with the sketch, the number, or both?
- How should standing recover after a complaint - time, apology, or fixing the yard?
- When a yard is partially contained, what is the honest way to show the remaining risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Yard card shows containment state, ditch proximity and the last rain before a containment decision.
- [ ] The routed share is labelled a model estimate with its inputs, and forecast rain is shown as a band, not a point.
- [ ] A complaint, when it fires, names the yard, the rain and the share at the time, and links to the enabling action.
- [ ] The card distinguishes yard-runoff setbacks from manure-application setbacks.
- [ ] Where containment is fixed by the engine at the only live caller, the UI must not promise that the player's containment actions change the Night routing - it must say what the player can actually change.
- [ ] Containment and stack moves end in a receipt with the state after, the cost posted, the hours used and the share the next rain routes; "Do another" keeps the yard selected.
- [ ] The containment dialog shows cost, crew hours, the current share against the estimated share after as a range, and the standing at risk before the order can be placed.
- [ ] Yard, stack and ditch are pickers with readable labels; no raw ditch id is typed and the setback distance sits beside each destination choice.
- [ ] An unavailable containment action stays visible with its reason (crew hours or cash), never a disabled button with an invisible cause.
- [ ] The yard page at 360 px has no horizontal overflow, the containment dialog is axe serious/critical clean, and Escape closes it with focus returned to the Yard card.

## Core dependencies (out of scope)

- The conveyance share, sediment loss and the contamination trigger are engine calibration; the UI displays them.
- The Night drainage pass and whether yard containment is an input or hardcoded at the caller are engine behaviour; the UI can only show what the engine actually consumes.
- Manure set backs, complaint posting and community standing are engine authority.
- Where a derived value is not published, the UI keeps an honest unavailable state instead of reconstructing it.
