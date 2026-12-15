# Lime-capable spreader - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-24-lime-capable-spreader.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your soil is turning sour and the crop is telling you. You read the pH map, order the lime, kit out the spreader, and put the right tonnage on the right field before the window closes. Next season the field answers with a better stand.

## Goals

- Make soil pH and lime need visible and actionable: a pH map, a recommendation, and a clear "lime here" state.
- Teach that lime is slow and conditional: fresh lime, an acidic field and time to react; stale lime on a high-pH field is money wasted.
- Make the `lime_spreader_kit` requirement obvious: a kit-less spreader cannot claim lime capacity.
- Show the expected pH change before tons are spent.
- Respect the 7-day acquisition lead and the trafficability window.
- Keep wear, service, breakdown, repair and lay-up in the same asset page.
- Every application traceable to pH and the next crop.

## Where it appears

- **Guided Farm:** a "Lime needed" card when a field is below the pH target; a **Lime Planner** with a pH gauge and expected delta; a kit-required card; a next-season pH response card.
- **Manual:** the spreader in the machinery roster; a `fertilize` work-order form with field, product, rate and tractor; factory-option panel for the kit; lime inventory; repair and lay-up forms.
- **AI cockpit:** a lime job view showing the model's field choice, tonnage, expected versus actual pH, kit status and cost.

## Core loop

1. **Notice** - the field card shows "pH 5.6 - below target" and the spreader chip shows "No lime kit / Lime kit installed".
2. **Choose** - open the planner and select the field with its recommendation in tons.
3. **Adjust** - set the rate within the recommended band; the preview shows expected pH delta and cost.
4. **Confirm** - review tons, hours, diesel, cost, and a "lime is stale / field already sufficient" warning.
5. **See** - the lime applies, the pH forecast updates, and the field records the application date.
6. **Continue** - wait for the pH response; re-test next season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease spreader | Shop > Machinery | New, used or lease | Cash or lease posts; 7-day lead |
| Add lime kit | Spreader detail > Options | Lime spreader kit | Cost and capacity note added; `fertilize` required |
| Attach | Spreader card > Attach | 75 hp+ tractor | Attachment bound; 0.5 h charged |
| Spread lime | Field card, plan queue | Field, tons, operator | Work order runs; lime inventory debited; pH forecast changes |
| Buy lime | Lime inventory > Buy | Tons | Inventory increases; cost posts |
| Service / repair | Spreader card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Spreader card > Winter | Confirm | Fee posts; unavailable until reactivated |
| Sell / auction | Holdings > Spreader | Private or auction | Proceeds or receivable |

- Tons are a stepper bounded to the recommendation band and, if the hopper binds, the hopper limit, with a unit chip (t) and a default at the recommendation; field and operator are pickers, and the lime lot is a picker showing its freshness date rather than an id.

## Screens and panels

- **Lime Planner:** field picker with pH, target band, lime recommendation in tons, lime freshness, trafficability; rate stepper; preview of expected pH delta, tons, hours, diesel and cost.
- **pH gauge:** a colored band with the field marker, the target range, and a plain verdict ("Acidic - lime will help" / "In band - skip" / "Too fresh - wait").
- **Kit card:** state and one-click option, with the explanation "The spreader needs the lime kit to carry lime."
- **Lime inventory panel:** tons on hand, freshness date, source, and a buy action.
- **Spreader asset page:** condition ring, hours, service due, kit state, attached tractor.
- **Shop compare card:** new / used / lease, 7-day lead, 75 hp, 12.2 m, kit price.
- **Records:** lime log by field with tons, date and pH response.

## Feedback and consequences

- **Before commitment:** tons, hours, diesel, cost, expected pH delta, and warnings for stale lime, an already-sufficient field, or a wet/frozen field.
- **After commitment:** lime inventory drops, the field records the date and tons, the pH forecast moves, and the ledger posts.
- **Staleness:** "This lime is old - expected pH change is reduced" with a buy-fresh shortcut.
- **Sufficiency:** "This field is already in the target band - spreading now is unlikely to pay" is a warning, not a silent block, unless the engine enforces a hard ceiling.
- **Kit missing:** the job is refused with a one-click "Add lime kit" path.
- **Lead time:** the shop and holdings show the delivery date; a plan that needs the spreader sooner offers the contractor alternative if one exists.
- **The deal before the trigger:** the preview shows tons, pH now → expected, hours, litres, dollars and lime left in inventory in one block, with the stale-lime and sufficient-field warnings attached to the same numbers.
- **In-dialog receipt:** the result stage seals the application and keeps the settled tons, pH forecast, cost and the application date recorded on the field with "Lime another field" and "Done".

## Progression and unlocks

- Unlocks when a field drops below the pH target or the first lime recommendation appears; the first job is guided with a fixed rate.
- Later unlocks: rate choice, kit option, lime purchasing and freshness, pH response tracking, service and repair.
- Knowledge cards: "Why pH matters", "Fresh lime reacts faster", "Don't lime a sweet field".

## Failure and recovery

- **7-day lead not cleared:** delivery tracker plus alternative.
- **No kit where lime is required:** refusal with the kit action.
- **No lime inventory:** queue with "Buy lime".
- **Wet or frozen field:** refusal with next window.
- **Unqualified operator / dry tank / grounded spreader:** specific card with next step.
- **Failed cold start / rejected repair / failed auction:** unchanged state and next step.
- **Retry:** no double-applied tons, no double charge, no duplicate pH record.

## Workers and automation

- Spreading is a crew duty with a tractor-operator requirement.
- A lime plan can be queued per field and delegated; the queue shows the kit/lime prerequisites and will hold until they are met.
- The AI cockpit shows each application, the expected pH delta and the actual next-season response.

## Accessibility and comfort

- Keyboard: the planner is fully operable; the primary action follows the preview.
- The pH gauge uses labeled bands and a text verdict, not color alone.
- Warnings use icon + text.
- Reduced motion removes gauge animation.
- Units shown (t, ac, h, L, hp, m); pH is explained as a scale with a target band.
- Tables have headers and readable row heights.
- At 360 px the pH gauge, tons stepper and preview lines stack with no horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The pH gauge announces the value, the target band and the verdict as text, and "Spread lime" matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be acidic or sweet and that crops have a preferred pH.
- **Likely misconception:** lime fixes a field instantly, or any field benefits. Lime is slow, needs a genuinely acidic field, and stale lime reacts poorly, so the pH gauge must show the target band before tons are spent.
- **First success:** lime one deficient field with the guided rate and see the pH forecast move and the field record the date.
- **Teaching order:** the pH gauge and target band, the tons recommendation, the lime kit requirement, lime freshness, then lead time.
- **Safe practice:** a rejected job does not double-apply or double-charge, and warnings for stale lime or a sufficient field appear before confirm.

## Usability risks

- **Spreading on a field already in the target band** - prevention: "This field is already in the target band - spreading now is unlikely to pay"; recovery: the planner suggests a different field.
- **Missing the lime kit** - prevention: the job is refused with the explanation and a one-click "Add lime kit"; recovery: the kit action is inside the refusal.
- **Using stale lime** - prevention: "This lime is old - expected pH change is reduced" with a buy-fresh shortcut; recovery: the inventory panel shows the freshness date.
- **Ordering too late** - prevention: the 7-day lead is on the shop and holdings; recovery: the contractor alternative if one exists.
- **A field greyed out with no reason** - prevention: disabled fields say why ("pH in band", "too wet", "no lime inventory"); recovery: the row offers the fix (buy lime, wait for window).
- **A missing pH reading treated as neutral** - prevention: an untested field shows "pH not tested" instead of a mid-band marker; recovery: the planner offers a soil test before tons are spent.
- **The expected pH delta read as settled** - prevention: it is labelled a forecast with the slow-response note; recovery: the next-season card shows the measured response.

## Emotional experience and pacing

- **Before:** diagnosis - the crop is telling you the soil is sour.
- **During:** measured, intentional spreading.
- **After:** patient hope - the pH response comes next season.
- **Peak and ending:** the pH delta preview settling is the peak; the next-season response card is the ending. Remove the waste of liming a sweet field.

## Juice and feedback moments

- **Lime applies** (level 2): the tons counter falls and the pH marker nudges toward the band; reduced motion: final marker; sound: spreader fan, opt-in.
- **pH gauge verdict** (level 1): the field marker and verdict text update; reduced motion: same; sound: none.
- **Kit required card** (level 1): the one-click kit action is highlighted; reduced motion: same; sound: none.
- **Stale lime warning** (level 1): the freshness chip turns amber; reduced motion: same; sound: none.

## Open questions

- How quickly does pH respond, and will a student see the benefit in the same playthrough?
- Is the lime kit requirement memorable, or does it feel like arbitrary friction?
- Should the spreader be used for other products as well, and does that confuse lime?

## Acceptance criteria

- [ ] A student can lime a deficient field without reading JSON or a tool name.
- [ ] The kit requirement is explained and fixable in one click.
- [ ] The expected pH delta is shown before tons are spent.
- [ ] Stale lime and an already-sufficient field produce plain warnings.
- [ ] The 7-day lead is visible before purchase and tracked after.
- [ ] Lime tons, hours, diesel and cash change exactly once.
- [ ] The lime log and pH response are inspectable.
- [ ] Retrying a rejected job does not double-charge or double-apply.
- [ ] No raw tool name, JSON or id appears on the lime surface; the lime lot is chosen by name with its freshness date, and the field by name with its pH.
- [ ] Tons are bounded (recommendation band and the hopper only if it binds), unit-labelled and defaulted to the recommendation.
- [ ] The pH delta is labelled a forecast, and an untested field shows "pH not tested" instead of a mid-band marker.
- [ ] The kit requirement is explained and fixable in one click, and the receipt keeps the settled tons, date and pH forecast.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the kit refusal path (refused, kit added, then allowed).

## Core dependencies (out of scope)

- The exact pH buffering, lime dissolution, crop-response and staleness math are engine-owned.
- The hopper capacity is a modeled weight; whether it caps a per-pass tonnage is engine-dependent. If it does not bind, the UI should not draw a fill bar that pretends it does.
- Whether pH sufficiency or lime staleness is a hard booking gate is engine-dependent; the UI should warn rather than promise a block it cannot enforce.
- Working width, tractor requirement, kit terms and lead time come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
