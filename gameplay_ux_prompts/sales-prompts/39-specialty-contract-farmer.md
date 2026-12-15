# Specialty contract programmes - gameplay UX prompt

> Adapted from `prompts/sales-prompts/39-specialty-contract-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Sign a crop into a premium programme, do the paperwork and cleanout properly, and watch a specialty buyer pay well above the elevator - or get turned away at the gate because one document was missing, and learn exactly why.

## Goals

- Make programme terms readable: premium, specs, off-type tolerance, isolation distance, cleanout requirement, required documents and delivery window.
- Show every gate as a checklist item with a plain "why" and a one-click way to fix it.
- Teach that identity is stamped on the lot: the player prepares a lot, they cannot relabel it by claiming it is something else.
- Make a failed lot a real, understandable downgrade (commodity price less a capped discount), never a mystery or a silent no-op.
- Reward preparation - clean bins, filed documents, sampled off-type - and let the player see the premium they earned line by line.

## Where it appears

- **Guided Farm:** a "Specialty programme" card on the Market board while a programme is open; a lot passport on every harvested lot; suggestion cards ("Sample your malting barley", "Your cleanout evidence is incomplete"); settlement results in the inbox.
- **Manual:** Markets > Specialty, plus lot detail and cleanout work orders in the task list.
- **AI cockpit:** a programme filter showing the model's document filing, sampling and delivery calls with each gate result and rejection reason.

## Core loop

1. **Notice** a programme card with a premium badge, a delivery deadline and a "documents required" chip.
2. **Read** the terms panel: specs, tolerance, isolation, cleanout hours, premium ceiling and what a failed lot pays.
3. **Prepare** the lot: file documents, clean the combine and each bin, keep the crop isolated, take a sample.
4. **Check** the lot passport: conforming, at risk or failing, with the exact gate that decides it.
5. **Deliver** and review the settlement preview: quantity, premium, any discount, net.
6. **Confirm** and receive a settlement ticket in the inbox.
7. **Learn** from the ticket - premium paid or downgrade reason - and carry it into next season's plan.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse programmes | Market board > Specialty | Programme filter, crop | Cards with premium, deadline, documents and status |
| File a programme document | Programme detail > Documents | Document type, upload/record | Marks the document as filed; gate chip turns green |
| Start cleanout | Lot passport > Cleanout | Machine, bin list | Opens a cleanout work order; hours logged against the requirement |
| Record cleanout evidence | Cleanout work order | Hours, machine, bin | Evidence is attached to the lot; unevidenced 0/0 is not accepted |
| Take a sample | Lot passport > Sample | Sample size, lab | Shows off-type share against the tolerance |
| Check isolation | Lot passport > Isolation | Storage bin / field distance | Shows distance against the required isolation |
| Deliver to programme | Programme detail > Deliver | Lot, quantity, delivery day | Settlement preview, then ticket |
| Sell as commodity instead | Lot passport > Sell | Lot, quantity | Standard spot sale with no programme premium |

- Delivery quantity is a bounded number (minimum the buyer's lot minimum, maximum the lot quantity, default the whole lot) with the bushel unit chip and the remaining lot shown beside it; the lot and programme are pickers showing crop, variety, quantity and premium, never a programme or lot id.
- Cleanout hours are entered per machine and bin with a whole-hour bound and a running total against the requirement; the lab and sample size are pickers with the published turnaround shown.
- Every gate measure (off-type %, isolation metres, cleanout hours) is read-only on the passport - the player takes actions to change it, never types the measured value.

## Screens and panels

- **Programme board:** programme cards with crop icon, premium range, open/closed state, deadline countdown, and a "you are eligible / not yet" badge.
- **Programme detail:** a terms table (premium, specs, tolerance, isolation, cleanout, documents, delivery window, failed-lot price) and a "What this buyer checks" explainer.
- **Lot passport:** lot identity header (crop, variety, quantity, unit), stamped programme identity, and four gate rows - documents, cleanout, isolation, off-type - each with a state icon, the measured value, the requirement and an action button.
- **Cleanout wizard:** a short step list (machines, bins, hours per item) with a running total against the requirement and an evidence log.
- **Settlement preview:** gross at programme price, premium line, clamped discount line (with a note when the discount hit its ceiling), net; a side-by-side "as commodity" comparison.
- **Settlement ticket:** the final numbers, the programme name, the lot id and a link back to the passport.
- **Empty state:** "No specialty programmes are open for your crops right now. Elevator and direct sales are always available."

## Feedback and consequences

- **Before commitment:** the premium is always shown capped at the published ceiling, the discount is shown clamped at its published maximum, and the passport says which gates pass today and which would fail on delivery day.
- **After commitment:** a journal line ("Delivered 4,200 bu to the malting programme: premium 35¢/bu, discount 8¢/bu, net $X"), an inbox ticket and updated cash.
- **Warnings:** "Your cleanout evidence covers 1 of 3 bins", "This lot is 40 m from another wheat lot; 50 m is required", "Off-type share is 2.6% - the tolerance is 2%".
- **Never hide:** the difference between the programme price and the commodity price, the reason a lot was downgraded, or the fact that a failed lot pays less than commodity.
- **In-dialog receipt:** the delivery ends on a settlement ticket stage inside the dialog - programme, lot, quantity, premium, clamped discount and net, with the commodity comparison alongside - and "Deliver another lot" and "Done"; the ticket stays until dismissed instead of arriving only in the inbox.
- **Deal visible before commitment:** the settlement preview lists every gate with its measured value against the requirement, the premium capped at the ceiling, the discount clamped at its maximum, and both the programme net and the commodity net before Confirm; a gate predicted to fail is named in the same block, not discovered at the scale house.

## Progression and unlocks

- **New player:** specialty programmes appear after the first harvest and first elevator sale, as a "premium opportunity" card with a simple programme and only one document.
- **Mid game:** programmes with cleanout and isolation requirements; the passport adds the off-type gate; the player can compare several programmes side by side.
- **Later:** multi-lot contracts, programmes with delivery windows and buyer standing effects, and a "programme planner" that matches upcoming crops to open programmes.
- **AI cockpit:** the programme filter appears after the player has used AI mode on any sale.

## Failure and recovery

- "This programme requires a filed identity declaration. File it from the Documents tab." -> button "File document".
- "Cleanout is not evidenced (0 machines / 0 bins logged). Run a cleanout work order first." -> button "Start cleanout".
- "This lot is too close to a non-conforming crop (40 m of 50 m). Move it to a bin at least 50 m away." -> button "Choose another bin".
- "Off-type share is 2.6%, above the 2% tolerance. This lot will be downgraded and priced as commodity less a discount." -> button "Deliver anyway" with the exact price, or "Sell as commodity".
- "The programme closed on day 210. Deliveries after the window are not accepted." -> button "Find another buyer".
- Every rejection stays on the lot passport with a plain-language reason and the enabling action; nothing is a bare toast.

## Workers and automation

- Cleanout appears as a work order with machines and bins; the crew panel shows who is assigned and the hours logged.
- Sampling can be queued as a lab task; the passport shows "sample requested - results in 1 day".
- AI mode: the cockpit lists the documents the model filed, the sample it requested and the gate result for each delivery, so a student can see what the model checked before it sold.

## Accessibility and comfort

- Keyboard path: Market board -> programme card -> programme detail -> document/cleanout actions -> deliver dialog -> confirm, with a visible focus ring and focus trap in dialogs.
- Gate states use icon + text ("Pass", "Missing", "At risk"), never color alone.
- Numbers use units and tabular figures; premiums and discounts are always per bushel with a total in dollars.
- The settlement comparison is a table with a text summary; no chart is required to understand it.
- Reduced motion removes the ticket-stamp animation; the day advance is instant.
- Programme jargon (identity preserved, off-type, cleanout) has a tooltip glossary entry.
- At 360 px the lot passport's four gate rows stack with the measured value, the requirement and the fix button on their own lines, the settlement comparison scrolls inside its own table region, and there is no horizontal overflow.
- Axe reports no serious or critical violations with the settlement preview open; each gate's accessible name states the outcome and the numbers ("Documents: missing - identity declaration not filed"), and the "Deliver anyway" button names its consequence in its accessible name.
- The discount ceiling note and the gate states are announced in text, not only carried by a green/amber/red chip.

## Player mental model and learnability

- **Prerequisites:** the student has harvested and sold once at the elevator, and can read a lot passport.
- **Likely misconception:** a premium programme can be claimed by relabeling a lot. Identity is stamped on the lot; preparation is what earns the premium.
- **First success:** file one document on a simple programme, deliver a conforming lot, and read the premium line on the settlement ticket.
- **Teaching order:** programme card and terms, document gate, cleanout evidence, isolation, off-type sample, settlement preview versus commodity.
- **Safe practice:** the first programme has one document; every gate row pairs its measured value with the requirement and a fix action; "Sell as commodity" is always one click away.

## Usability risks

- **Accepting 0/0 cleanout as evidenced** - prevention: the passport marks unevidenced cleanout as Missing, never Pass; recovery: "Start cleanout" opens the work order.
- **Delivering with a red gate** - prevention: the passport predicts which gates would fail on delivery day; recovery: the downgraded ticket pays commodity less a discount and never shows the programme premium.
- **Missing the premium ceiling** - prevention: the premium is always shown capped at the published ceiling; recovery: the ticket notes when the cap applied.
- **Editing stamped identity** - prevention: the passport identity is read-only; recovery: there is no control to edit it, so the rule is learned by absence.
- **An unevidenced gate chip that looks disabled with no reason** - prevention: a missing gate shows its reason and its fix button in the same row; recovery: the row keeps the measured value and the enabling action after a refusal.
- **The premium preview read as settled before the lot is sampled** - prevention: the premium carries an estimate tag until the formal sample result exists; recovery: the ticket shows the spec result that decided the final premium.
- **A downgraded ticket's discount read as zero** - prevention: the discount line always appears, even at 0¢, with "capped at" noted when it hits the ceiling; recovery: the ticket repeats the reason and the commodity comparison.
- **The delivery quantity silently clamped to the contract** - prevention: the field's maximum is the contract remainder and an over-entry names it; recovery: the quick pick fills the legal maximum.

## Emotional experience and pacing

- **Before:** the pull of a premium opportunity.
- **During:** purposeful preparation - bin cleaning, documents, sampling - with visible gate progress.
- **After:** pride on a premium ticket; an understandable lesson on a downgrade.
- **Peak and ending:** the settlement preview is the peak; the inbox ticket is the ending. Remove ambiguity: the deciding gate is always named.

## Juice and feedback moments

- **Gate row turns green** (level 2): the state icon flips to Pass with the measured value; reduced motion: instant icon swap; sound: none.
- **Cleanout wizard** (level 1): bins fill in the running total against the requirement; reduced motion: progress text; sound: none.
- **Settlement preview** (level 1): programme versus commodity columns align with the discount clamped and noted; reduced motion: table only; sound: none.
- **Settlement ticket** (level 3): the ticket stamps into the inbox with the final numbers; reduced motion: static ticket; sound: a ticket stamp, opt-in.

## Open questions

- Is one document the right first gate, or does starting with cleanout teach the work better?
- Do students compare programme versus commodity prices before delivering?
- Is a ceiling note motivating or demotivating after a lot is already conforming?

## Acceptance criteria

- [ ] A student can find a programme, file its documents, prepare a lot and deliver it without reading JSON or a tool name.
- [ ] Every gate shows its measured value, the requirement and the action that fixes it before delivery.
- [ ] Delivery shows a settlement preview with premium, discount and net, and requires confirmation.
- [ ] A downgraded lot pays commodity less a discount, shows the reason and never displays the programme premium.
- [ ] Programme premium and commodity alternative are both visible before the player commits a lot.
- [ ] The settlement ticket and journal line reconcile exactly to the preview.
- [ ] The lot passport's identity is read-only: no control lets the player edit stamped identity or caller marks.
- [ ] A failed delivery leaves the lot saleable elsewhere and explains the next valid action.
- [ ] No raw tool name, JSON, lot id or programme id appears on the programme board, passport or ticket; the programme is named and the lot is shown by crop, variety and quantity.
- [ ] The delivery quantity is bounded by the contract remainder and the lot quantity, unit-labelled and defaulted, with an over-entry naming the remainder.
- [ ] Every gate measure on the passport is read-only and changes only through a named action (file, cleanout, resample, move bin).
- [ ] The settlement preview names each gate's measured value against its requirement, the capped premium, the clamped discount and both nets before Confirm.
- [ ] The settlement ends on an in-dialog ticket stage that reconciles exactly to the preview, including the discount ceiling note.
- [ ] A test names the downgrade behaviour: an out-of-spec lot's ticket shows commodity less the clamped discount and never the programme premium.

## Core dependencies (out of scope)

- Exact programme terms, premium ceilings, tolerance percentages, isolation distance, cleanout hours and failed-lot pricing come from the engine and catalog; the UI renders them as published values.
- A document-filing system with persisted document state is engine work if it does not already exist; the UX assumes documents can be filed and evidenced in state.
- Multi-year programme contracts, buyer standing effects and programme-specific quality tests depend on the core contract model.
- Lab turnaround and sampling precision are engine rules; the UI only shows the requested sample and the returned result.
