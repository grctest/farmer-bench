# Irrigation-winterisation farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/50-irrigation-winterisation-farmer.md`. Focus: the Guided Farm experience of closing out the irrigation system before the first hard freeze - deadline, status, burst pipes and repair.

## Player fantasy

The first hard frost is coming and the pivot is still full of water. You want the Water desk to feel like the week before winter: a deadline you can see, a system status you trust, the cold snap on the forecast, and the quiet knowledge of what a burst pipe costs. Closing out in time should feel like battening down the farm - a small, satisfying chore that saves a big, ugly bill - and missing it should feel like a real mistake with a real repair ticket, not a notice that fades.

## Goals

- **See the system:** whether irrigation exists, its winterisation status, and the deadline day.
- **Show the deadline:** the close-out window tracked with a countdown and enforced, not just mentioned.
- **Act honestly:** the close-out action shows what it actually changes; if the engine's service action does not winterise, the UI says so rather than implying it did.
- **Feel the freeze:** a cold snap is forecast with uncertainty, and an un-winterised system is exposed to it.
- **Settle the burst:** a burst pipe is charged, the repair is itemized, and the system's recovery state is visible.
- **Learn the timing:** the recap compares the close-out cost with the repair cost, so the deadline has a price.

## Where it appears

- **Guided Farm:** the Water desk with a Winterisation tab - a system card, a Deadline countdown, a Close-out action card, a Cold snap alert, and a Repair card; the season recap's irrigation panel.
- **Manual:** water-operations and service forms, with the pivot picker, winterisation status and the repair action.
- **AI cockpit:** the water and service calls the model made, the status changes returned, and any rejected call with its code.

## Core loop

1. **Notice** the deadline countdown, the system status and the cold snap forecast.
2. **Choose** to close out now, schedule the service, or risk waiting.
3. **Confirm** the action with its cost, what it changes, and what it does not change.
4. **See** the status update or the burst resolve with its repair ticket.
5. **Plan** next season's close-out from the recap's timing lesson.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the system | Winterisation tab | - | Irrigation present, status, deadline day |
| Read the deadline | Deadline card | - | Days remaining, window state, consequences |
| Service the pivot | Close-out card | Pivot, date | Work order; status changes as the engine records it |
| Read the cold snap | Weather strip | - | Freeze forecast with uncertainty and the exposed system |
| Repair a burst | Repair card | Pivot | Repair cost charged; system recovery state |
| Review the irrigation panel | Season recap | - | Close-out timing, burst events, repair spend |
| Book a service | Close-out card > Book | Pivot picker (name, acres, status), service date within the window | A work order with the quoted cost and the status change it does and does not make |

- Service controls: the pivot is a picker (name, acres, current status), never an id; the service date is bounded to the open window with the deadline as its maximum and today as the default; the cost is a read-only money field with the currency shown.

## Screens and panels

- **System card:** "Irrigation: pivot on North 40" with a status chip (open, serviced, not winterised, burst), and the last change day.
- **Deadline countdown:** a large day count with a progress bar to the deadline, a window label (open, closing, passed), and one sentence on what happens if it passes.
- **Close-out card:** the service action with its cost, the status it will produce, and an explicit line for what it will not do - "This service does not change winterisation status" when that is the engine's behavior.
- **Cold snap alert:** the forecast low with its uncertainty state, the days to the freeze, and the system's exposure ("not winterised: burst risk").
- **Repair card:** the burst's date, the pipe or pivot, the repair cost itemized, and the system state after repair.
- **Empty state:** "No irrigation system on this farm. Winterisation appears when a pivot is installed." with a link to the water desk.

## Feedback and consequences

- **Before commitment:** the service preview shows the cost, the work window and the exact status change; the repair preview shows the cost and the downtime.
- **After commitment:** a journal line such as "Serviced North pivot: status still not winterised. Deadline in 6 days. Repair after burst: 4,800." and the card updating.
- **Warnings:** deadline within 7 days, a freeze forecast while the system is not winterised, and a burst with a repair pending - each with the day and the cost.
- **Never hide:** what the service did not change, the repair cost, or the fact that the freeze forecast is uncertain.
- **In-dialog receipt:** the service receipt keeps the pivot, the cost, the status before -> after (including "still not winterised" when true), the deadline after the booking and a "Back to the desk" action; it stays until dismissed.
- **Deal visible before commitment:** the confirm step shows the cost, the exact status change, what it does not change and the days to the freeze in one block.

## Progression and unlocks

- **New player:** the system card and the deadline; the repair card appears only after the first burst.
- **Mid game:** the close-out action and the cold snap exposure unlock once a pivot is installed.
- **Later:** multiple pivots and the recap's timing comparison appear after the first winter.

## Failure and recovery

- "The deadline has passed and the system is not winterised." -> the card shows the exposure and the repair path.
- "This service does not winterise the system." -> the card says so plainly and points to the available close-out path if one exists.
- "A pipe burst overnight: repair required." -> the repair card opens with the cost and the recovery state.
- "Burst risk is unavailable for this system." -> the alert keeps the forecast and says the risk cannot be computed.

## Workers and automation

- Service and repair are work orders: the crew panel shows the technician, the hours and the phase, and the deadline card links to the booking.
- The queue flags a service booked after the deadline and offers the nearest earlier slot.

## Accessibility and comfort

- Keyboard path: Water desk -> Winterisation tab -> deadline -> service card -> confirm.
- Status uses words and icons as well as colour; the countdown is a number, not only a bar.
- Money uses the farm's currency with tabular figures; temperatures use C; days are plain integers.
- Reduced motion: the countdown ticks without animation; the burst card has no shake.
- Plain copy: "winterisation" is explained as "draining and protecting the system before freezing weather", and "burst pipe" as "water freezing and splitting the pipe".
- At 360 px the Winterisation tab stacks the countdown, the system card and the service card with no horizontal overflow; the confirm and cancel buttons meet 44 px.
- Axe reports no serious or critical violations on the tab and with the service dialog open; the tab's name matches its visible label and the countdown is announced as text, not only as a bar.

## Player mental model and learnability

- **Prerequisites:** the student knows water expands when it freezes and that pipes can split.
- **Likely misconception:** that any service visit protects the system. The close-out card states exactly what the service changes, so the player learns to read the status, not the verb.
- **First success:** getting the system to a protected status before the first hard freeze.
- **Teaching order:** system presence -> status -> deadline -> cold snap -> burst -> repair -> recap.
- **Safe practice:** Practice mode; the first winter is mild, and the repair is discounted.

## Usability risks

- **The service is assumed to winterise** - prevention: the card states the exact status change and what it does not do; recovery: the status chip stays visible after the action.
- **The deadline is missed silently** - prevention: the countdown is on the desk and warns at 7 and 2 days; recovery: the burst and repair make the consequence explicit.
- **The repair cost is a surprise** - prevention: the repair card itemizes it and the recap compares it with a timely close-out; recovery: the journal keeps the ticket.
- **Trust risk:** the burst risk and the forecast are estimates - prevention: both carry uncertainty labels; unavailable risk is stated.
- **The service button commits with the deadline as the only hint** - prevention: the confirm step repeats the deadline and the exposure if it passes; recovery: the work order can be rescheduled from the queue.
- **A missing status chip reads as "fine"** - prevention: an unpublished status shows "Status unavailable - the engine has not published it", never a green chip; recovery: the last change day and the journal.

## Emotional experience and pacing

- **Before:** a seasonal calm with an eye on the sky.
- **During:** a small, satisfying competence while closing out, or a knot of tension if the deadline is close.
- **After:** relief when the freeze passes protected, or a rueful, fair sting when the burst lands.
- **Peak and ending:** the peak is the first hard freeze with the status chip protected; the ending is the recap's cost comparison. Remove the feeling that the deadline was a trick: it is visible from the start.

## Juice and feedback moments

- **Status becomes protected** (level 2): the status chip flips with a small stamp and the deadline bar dims; reduced motion: final chip; sound: one valve closure, opt-in.
- **Cold snap arrives** (level 2): the alert settles on the actual low and the system card shows protected or exposed; reduced motion: final card; sound: a cold wind note, opt-in.
- **Burst repaired** (level 3): the repair ticket settles its total and the status returns to working; reduced motion: final ticket; sound: one wrench clink, opt-in.

## Open questions

- Should the deadline be a hard day or a weather-triggered one?
- Is the repair cost more teachable as an absolute figure or as a multiple of the close-out cost?
- What should the player see when the engine's service action cannot winterise - a blocked path or an alternative action?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The system's presence, winterisation status and deadline are visible on the Water desk.
- [ ] The close-out action states exactly what it changes and what it does not.
- [ ] A freeze forecast shows uncertainty and the system's exposure is named.
- [ ] A burst pipe is charged with an itemized repair and the recovery state is visible.
- [ ] The recap compares close-out timing with repair spend.
- [ ] Any status or risk the engine does not publish shows an honest unavailable state.
- [ ] No raw pivot id, tool name or JSON appears; the pivot is a named picker and the date is bounded to the open window with today as its default.
- [ ] The confirm step shows the cost, the exact status change and what it does not change before the player commits.
- [ ] The service receipt stays in the dialog with the status before -> after and the deadline after the booking.
- [ ] The countdown, temperatures and money carry units and read as text, and an unpublished status shows unavailable with a reason.
- [ ] At 360 px the tab has no horizontal overflow and a test names the deadline warnings at 7 and 2 days.

## Core dependencies (out of scope)

- The winterisation deadline, status, burst outcome and repair cost are engine systems; the UI displays them.
- Cold snap generation and the freeze trigger remain engine weather authority.
- The pivot service action and what it changes are engine authority; the UI must not promise more than it records.
