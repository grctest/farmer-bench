# Custom baling - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-05-custom-baling.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The hay is down and the sky is deciding what to do next. You bring in a baling crew at the right moment, or you gamble on the weather and end up with mouldy bales your herd won't thank you for. Hiring a crew gets the field baled - curing and quality are still your call.

## Goals

- Let the player hire a baling crew during a curing window and turn a cut field into stored feed they can actually use.
- Keep the farmer's responsibility visible: the crew bales, but moisture and weather decide whether the hay is good.
- Make the seasonal crunch legible: a mid-season peak, a shared crew pool, and rising prices in popular weeks.
- Keep the relationship honest: standing buys crew access, never a guarantee of dry hay.
- Avoid the false comfort of "paid = perfect feed".

## Where it appears

- **Guided Farm:** Field card "Hay ready to bale?" with a moisture badge and a curing estimate; Contractor Board entry "Custom baling"; bale-quality report; Holdings link to stored forage; plan-queue contract card.
- **Manual:** Machinery -> Hire contractor form (service: baling, field, acres, week); machinery-status quotes; shared-market capacity; forage and bale work-order details; field swath panel.
- **AI cockpit:** the job trace shows the agent checking the forecast and swath moisture, reading quotes, booking a week, and afterwards reconciling bale quality and stored feed. A decision line states "booked crew, curing risk retained by farm" or "declined - rain forecast".

## Core loop

1. **Notice** - a cut field shows a swath, a moisture reading and "Curing: 70% - 2 more dry days".
2. **Check** - open the field card for the drying forecast, rain risk and the herd's feed gap.
3. **Choose** - open the baling crew board and compare the quote for each of the next 8 weeks, or wait.
4. **Confirm** - book a crew for the field and week. The preview shows rate, total, crew-days, moisture risk and the cancellation penalty.
5. **Afterwards** - read the bale-quality report: bales stored, moisture band, quality grade, any spoilage. Next: feed the good bales, or rebook if rain ruined the swath.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect swath | Field card -> Hay | Field | Shows moisture, curing progress, rain risk and feed use |
| Open baling crew | Contractor Board | - | Quotes and capacity for the next weeks |
| Compare weeks | Quote strip | Week | Rate, booked share, crew-days left and forecast |
| Book crew | "Book this week" | Field, acres, week, offer | Reserves crew-days and locks cost |
| Adjust acres | Wizard | Integer acres | Crew-days and total update |
| Confirm | Review step | - | Contract appears in the plan queue |
| Cancel | Contract card | Confirmation | 25% penalty, standing drop, crew-days released |
| Delay baling | Field card | - | Keeps the swath growing; warns about rain and over-curing |
| View bale report | Completion card | Bale | Quality, moisture and spoilage detail |
| Book a baling week | Booking wizard | Field: cut-field picker (name, acres, moisture); acres: integer, 1 to the field's size, prefilled; week: defaulted to the first with crew-days; offer: $/acre, prefilled at the quote | Review repeats the moisture band and "the crew bales what's there" beside the total; a wet-swath booking keeps the warning on the receipt |

## Screens and panels

- **Baling board card:** "Custom baling", a one-line promise ("Bales your cut hay - curing stays with you"), price range ("$14-$35/acre by demand"), next available week and capacity pill.
- **Booking wizard:** Field (prefilled with a cut field) -> Week (quote strip plus a weather icon per week) -> Review (total, crew-days, moisture risk, penalty).
- **Swath panel:** a small field strip with swath rows, a moisture dial, a curing bar and a rain-risk ribbon; a "Bale now" vs "Wait" comparison.
- **Bale-quality report:** bales stored, average moisture, grade (good / feed / mouldy), estimated herd value and a line explaining what moved the grade.
- **Feed link:** the stored bales appear in Holdings; tapping one opens the lot with quality and location.
- **Contract card:** field, week, acres, crew-days, locked cost, status and the "curing risk: yours" reminder.

## Feedback and consequences

- **Before commitment:** rate, total, crew-days, week, forecast, moisture band and a plain warning: "The crew bales what's there. If the swath is wet, the bales will be wet."
- **After booking:** a journal line with the locked expense and the crew week, plus an inbox note.
- **After baling:** the report shows bales and quality. A wet-swath booking can produce spoiled bales; the UI explains why rather than hiding it.
- **Never:** a paid booking silently creating perfect dry hay. If the engine produces feed, the quality must be derived from moisture and weather that the player could see.
- Hedging: the price strip shows when a week is expensive because many farms are baling; no amount of money changes the crew's capacity.
- **In-dialog receipt:** booking ends in the dialog with week, acres, crew-days, rate, total, penalty and "curing risk stays with you", plus "Book another field" and "Done"; it stays until dismissed. The bale report opens as the settlement receipt in the same shell, never as a toast.
- The Review step shows the deal beside Confirm (acres x rate = total, cash after, 25% penalty) together with the moisture reading it is based on - or "moisture not measured" when there is none.

## Progression and unlocks

- Unlocks with the first hay or straw crop.
- First task: bale one field and store usable feed.
- Later layers: balancing the herd's feed need against the curing window, rebooking after rain, and using the stored-feed quality report to plan next season's hay acres.
- Complexity grows with weather volatility and herd size, not with more menus.

## Failure and recovery

- **Wet swath:** the wizard warns "Moisture is high (e.g. 28%). Bales may spoil." The player can wait, book anyway, or cancel.
- **Rain during curing:** the field card turns to "Rain-damaged swath" with a re-curing or bale-anyway choice and an honest value estimate.
- **Peak week full:** "No crew-days left in Week 24. Next: Week 25." with a jump.
- **Wrong phase / field not cut:** inline refusal with the next valid action ("Cut the hay first").
- **External labour disabled:** the board is hidden with an explanation.
- **Cancellation:** preview of the 25% penalty and -3 standing, then a receipt.
- **No phantom feed:** a cancelled hire never leaves bales behind; the contract card and Holdings agree.

## Workers and automation

- Hired crew-days stand in for an owned baler and operator; the UI labels the source of the work and never adds both.
- The plan queue can chain "cut -> bale -> store" with a preview of each step.
- Suggestions: "Hay on Field 2 will be ready in 2 days; the crew's peak week is filling."
- In AI mode the agent decides whether to book, wait or cancel; the cockpit shows the moisture and forecast inputs behind the choice.

## Accessibility and comfort

- Moisture and quality are shown with a label and number, not only a colour band.
- The quote strip is a keyboard-navigable table with text summaries per week.
- Confirmation announces total cost and penalty through a live region.
- Money is shown in dollars with cents; bale counts and acres are integers.
- Reduced motion removes drifting clouds and shimmer; the forecast stays readable as text.
- The bale report can be opened from both the journal and Holdings, so no one has to hunt.
- At 360 px the quote strip becomes per-week cards with no horizontal overflow, and "Book this week" keeps a 44 px target.
- Axe is clean for serious/critical; the moisture dial's accessible name carries the same value as the visible label ("Moisture 28% - may spoil"), and no button is named by a service id.

## Player mental model and learnability

- **Prerequisites:** the student has cut hay (a swath on the field) and knows stored bales feed the herd.
- **Likely misconception:** "paying the crew guarantees good hay." The crew bales what is there; moisture and weather decide the grade, and the wizard says so before booking.
- **First success:** bale one field in a good curing window and find the stored bales in Holdings with a quality grade.
- **Teaching order:** curing and moisture, weather risk, the crew quote, then reading the bale-quality report.
- **Safe practice:** the "Bale now" vs "Wait" comparison on the swath panel lets a student weigh a wet swath before committing.

## Usability risks

- **Booking on a wet swath** - prevention: the wizard warns with the moisture value ("Moisture is high (e.g. 28%). Bales may spoil."); recovery: the choice is explicit - wait, book anyway, or cancel - and the report later explains the grade.
- **Assuming rain-damaged hay is ruined with no options** - prevention: the field card turns to "Rain-damaged swath" with re-curing or bale-anyway choices; recovery: the honest value estimate accompanies each option.
- **Raising the offer to conjure crew-days** - prevention: the quote strip explains that popular weeks are expensive, not more available; recovery: the capacity calendar shows remaining crew-days.
- **Trusting a cancelled hire to leave bales** - prevention: the cancel dialog states the penalty and that no bales exist yet; recovery: the contract card and Holdings agree after cancellation.
- **A missing moisture reading shown as a dry band** - prevention: an unmeasured swath reads "moisture not measured" in a neutral state, never a dry band; recovery: the wizard offers to wait for the next reading or keeps the unmeasured warning on the receipt.
- **A forecast week shown as certain** - prevention: each week carries a rain probability ("40% rain"), not a settled sun icon; recovery: the swath panel re-checks moisture and forecast before the crew arrives.

## Emotional experience and pacing

- **Before:** weather-watch tension - the hay is down and the sky is deciding.
- **During:** a real gamble, made legible by the moisture dial and the rain-risk ribbon.
- **After:** satisfaction with good bales, or an honest explanation when the grade drops.
- **Peak and ending:** the bale-quality report is the peak; the feed lot in Holdings is the ending. Remove any false comfort that a paid crew equals perfect feed.

## Juice and feedback moments

- **Curing bar advances** (level 1): the moisture dial and curing bar update with a "dry days remaining" label; reduced motion: static bar; sound: none.
- **Booking confirmed** (level 2): the contract card shows the week and the "curing risk: yours" reminder; reduced motion: static card; sound: calendar stamp, opt-in.
- **Bale report** (level 3): bale count counts up and the grade stamp settles with the herd value; reduced motion: final values with a highlight; sound: twine snap, opt-in.
- **Rain during curing** (level 2): the field card flips to rain-damaged in amber, not alarm red; reduced motion: instant flip; sound: none.

## Open questions

- Does the moisture band make sense to a student before they see a spoiled bale, or only after?
- Should the wizard block a clearly wet swath or always allow the mistake with a warning?
- Is the feed-value estimate in the bale report trustworthy enough to show, or should it be a range?

## Acceptance criteria

- [ ] A student can bale a cut field and find the stored bales without reading a tool name.
- [ ] The booking preview states that curing and hay quality remain the farmer's risk.
- [ ] A wet-swath booking produces an explained quality outcome, never perfect feed for free.
- [ ] The result appears in the journal, the bale report and Holdings, and can be inspected.
- [ ] A full week offers the next available week instead of a dead end.
- [ ] Cancelling previews penalty and standing, then leaves no phantom bales or charge.
- [ ] The crew quote cannot be raised to manufacture crew-days.
- [ ] Booking and the bale report each end in an in-dialog receipt; the report is reachable from the receipt, not only a toast.
- [ ] Acres are bounded to the cut field and prefilled; the week defaults to the first with crew-days; the moisture band or "not measured" is shown before Confirm.
- [ ] A wet-swath booking keeps the warning on the receipt and the report explains the grade from moisture and weather the player could see.
- [ ] At 360 px the quote strip has no horizontal overflow, controls meet 44 px, and the wizard is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical, and a test names the no-phantom-bales rule after a cancelled hire.

## Core dependencies (out of scope)

- Hay-curing, moisture and spoilage math, and whether a baling hire produces real feed inventory, are engine-owned. The UX can only promise that whatever happens is shown honestly.
- Detailed hay-quality grading and its effect on livestock performance need core forage work; this prompt asks for a readable report, not a new nutrition model.
- Weather forecast precision is a simulation dependency; the UI must show uncertainty rather than pretend to certainty.
