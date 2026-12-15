# Custom baling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-05-custom-baling.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: baling capacity is priced and the equipment desk already shows windrow bale windows, moisture bands and stored-lot quality, but the contractor hire is recorded-only (it moves no hay), the booking flow never shows moisture, curing risk or the follow-up bale action, and there is no bale-quality report tying the hire to stored feed.

## What the prompt asks for

- A cut field is legible: swath, moisture reading, "Curing: 70% - 2 more dry days", rain risk and the herd's feed gap.
- A "Hay ready to bale?" field card with a moisture badge and curing estimate, plus a Holdings link to stored forage.
- The Contractor Board carries a "Custom baling" card with a one-line promise, price range, next available week and capacity pill.
- A booking wizard (Field -> Week -> Review) prefilled with a cut field, a weather icon per week, and a Review that repeats the moisture band and "the crew bales what's there".
- The preview shows rate, total, crew-days, week, forecast, moisture band, the curing-risk warning and the 25% cancellation penalty.
- A bale-quality report: bales stored, average moisture, grade (good / feed / mouldy), estimated herd value and a line explaining what moved the grade; the bale report opens as a settlement receipt, never a toast.
- The stored bales appear in Holdings with quality and location, and the feed lot is reachable from the report.
- A wet-swath booking is allowed but warned, produces an explained quality outcome, and never perfect dry hay for free.
- A "Bale now" vs "Wait" comparison on the swath panel makes the curing gamble legible.
- Cancelling previews the 25% penalty and -3 standing, then leaves no phantom bales or charge.
- A full peak week offers the next week; a rain-damaged swath offers re-curing or bale-anyway with an honest value estimate.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cut-field swath card with moisture, curing estimate and rain risk | partial | partial | no | The equipment desk renders windrows with a bale-window estimate and a Bale button (`equipment-desk.tsx:2600-2660`); lot quality carries moisture-band copy (`lot-quality.ts:892-918`), but the field card has no swath/moisture block and no curing progress. |
| Baling crew card with promise, price, capacity pill | partial | no | no | "Baling" is one row in a shared list (`contractor-desk.tsx:44,58`); no promise, price range or per-service capacity pill, and the row's Book button binds by word match, not to `hire_contractor service=baling`. |
| Wizard prefilled with a cut field, week weather icons, moisture band on Review | partial | partial | no | The wizard lists all fields with crop and acres (`contractor-booking-wizard.tsx:146-172`) and weeks show only capacity and rate (`:219-247`); there is no weather icon, moisture band or "the crew bales what's there" line. |
| Preview of rate, total, crew-days, forecast and curing risk | partial | partial | no | The estimate has acres, week, rate, capacity and crew cost (`contractor-plan.ts:54-68`); crew-days are computed server-side (`hire-contractor.ts:497`), and the preview notes are generic (`contractor-booking-wizard.tsx:121-144`). |
| The hire does not pretend to bale | no | no | no | Baling is recorded-only in the engine (`hire-contractor.ts:61-65,624-647,785-796`; next tool `manage_forage`, `contractor-capacity.ts:75`), but the board's recorded-only warning tests the catalog description and never renders (`contractor-desk.tsx:311-315`). |
| Bale-quality report as a settlement receipt | partial | partial | no | Bales become graded lots with quality copy in Holdings (`lot-quality.ts:892-918`) and the journal notices the settlement; no report card shows bales, moisture, grade, herd value and cause. |
| Feed link from the bale result to Holdings | partial | partial | no | Stored lots are in the Storage desk and Holdings; no link exists from a bale result or contract card to the lot. |
| Wet-swath warning and explained outcome | partial | partial | no | The `bale forage` action says wet or unfinished windrows are refused (`action-catalog.ts:302-306`) and the engine caps grade for mustiness (`forage.ts:305-343`); the contractor wizard says nothing about moisture. |
| "Bale now" vs "Wait" comparison | partial | no | no | The windrow row shows a bale-window estimate (`equipment-desk.tsx:2628-2629`) but no side-by-side value comparison for waiting. |
| Contract card and cancellation | partial | partial | no | Bookings show `status · cap · day/week` (`contractor-desk.tsx:113-121,353-395`) with status hard-coded `locked` (`observe-views.ts:5475`); `cancel_contractor_booking` exists in the engine (`machinery.ts:2006`) but not in the Astro catalog. |
| Rain-damaged swath recovery | partial | partial | no | Moisture and rain adjustments live in the forage engine (`forage.ts:585-586`); no field-card "rain-damaged" state or re-cure/bale-anyway choice is rendered. |

## Gaps

- The contractor baling row is decorative: the service match is textual against a generic hire action, so the Book button is disabled and never opens `hire_contractor` with `service: baling` (`contractor-desk.tsx:251-264,317-326`).
- The one warning that matters - the hire moves no hay - is dead code because it checks `/recorded[- ]only/i` against the catalog description rather than the engine `recordedOnly`/`nextEnablingTool` fields (`contractor-desk.tsx:311-315`; `protocol.ts:1530-1545`).
- Nothing in the booking flow shows swath moisture, a forecast per week or the grade risk, so the central "the crew bales what's there" lesson is absent (`contractor-booking-wizard.tsx:111-144`).
- The windrow bale-window UI lives in the equipment desk, disconnected from the crew board; a player who books baling is never handed off to `bale_forage`.
- There is no bale-quality report and no link from a contract or journal line to the stored lot, so the cost and the feed never reconcile.
- Bookings freeze at `status: 'locked'`, and `recordedOnly`/`nextEnablingTool` never reach the card (`observe-views.ts:5475`).
- No cancellation surface exists despite a real engine tool.

## Proposed UX

- **Field card hay line:** "Swath: 26% moisture · curing 2 dry days · rain 40% Tue" with one verb, "Bale or wait"; it opens the swath panel, not a generic form.
- **Swath panel:** a field strip with swath rows, a moisture dial with a text band ("26% - too wet for safe bales"), a curing bar and a rain ribbon; side-by-side "Bale now" (value estimate, grade risk) vs "Wait" (dry days, rain risk, over-curing risk).
- **Baling board card:** baler glyph, "Custom baling", "Bales your cut hay - curing stays with you", "$14-$35/acre by demand" (base $14, 2.5x ceiling), next week and a capacity pill with crew-days.
- **Baling drawer:** base rate, peak week 24, the 8-week strip with rate, booked share, crew-days left and a weather icon, the 9-week scan, "What this does / does not do" (books crew and cost; does not bale, does not guarantee dry hay), and the standing meter with the access-not-price line.
- **Wizard:** Field (cut fields only, with acres and moisture), Week (strip plus forecast), Review (acres x rate = total, crew-days, cash after, 25% penalty, the moisture band or "moisture not measured", and "The crew bales what's there. If the swath is wet, the bales will be wet").
- **Confirm receipt:** stays in the dialog with week, acres, crew-days, rate, total, penalty and "curing risk stays with you", plus "Next: bale the field" (deep link) and "Done".
- **Bale-quality report as the second receipt:** bales stored, average moisture, grade stamp (good / feed / mouldy), estimated herd value with a range, and one plain sentence on what moved the grade ("wet swath at 26% capped the grade"); a link opens the feed lot in Holdings.
- **Contract card:** field, week, acres, crew-days, locked cost, status, the "curing risk: yours" reminder and a Cancel verb with the penalty preview.
- **Rain-damaged state:** the field card flips to amber "Rain-damaged swath" with "Wait to re-cure" and "Bale anyway" each carrying an honest value estimate.

## Data and server needs

- Surface `recordedOnly` and `nextEnablingTool` from `ContractorBookingView` (`protocol.ts:1530-1545`) and from the hire response (`hire-contractor.ts:1174-1180`) on the contract card and the wizard.
- Project swath moisture, curing progress, rain risk and the safe-storage band from the forage engine (`forage.ts:73-99,156-166,517-527,585-586`) into the field observation used by the card.
- Project the bale grade cap and heating risk (`forage.ts:305-343`) into the bale report so the grade is explained from moisture and weather the player could see.
- Expose a bale-result projection (bales, average moisture, grade, herd value range, lot id) from `bale_forage`/`manage_forage` settlement, and link it to the stored lot.
- Expose `cancel_contractor_booking` (`machinery.ts:2006`) through the action catalog with a penalty and standing preview.
- Keep unmeasured moisture absent and labelled "not measured"; never default it to a dry band.

## Accessibility

- Moisture and quality always show a label and number, never only a colour band; the dial's accessible name carries the same value as the visible text ("Moisture 28% - may spoil").
- The quote strip is a keyboard-navigable table with a text summary per week; at 360 px it becomes per-week cards with no horizontal overflow and 44 px targets.
- Confirmation announces total cost and penalty through a polite live region.
- Money shows dollars and cents; bale counts and acres are integers with units.
- Reduced motion removes drifting clouds and shimmer; the forecast stays readable as text.
- The bale report opens from the journal and Holdings alike, so no one has to hunt for it.

## Player mental model and learnability

- **Prerequisites:** the student has cut hay (a swath on the field) and knows stored bales feed the herd.
- **Likely misconception:** "paying the crew guarantees good hay." The crew bales what is there; moisture and weather decide the grade, and the wizard says so before booking.
- **First success:** bale one field in a good curing window and find the stored bales in Holdings with a quality grade.
- **Teaching order:** curing and moisture, weather risk, the crew quote, then reading the bale-quality report.
- **Safe practice:** the "Bale now" vs "Wait" comparison lets a student weigh a wet swath before committing.

## Usability risks

- **Booking on a wet swath** - prevention: the wizard warns with the moisture value and the safe band; recovery: wait, book anyway or cancel, and the report later explains the grade.
- **Assuming rain-damaged hay is ruined** - prevention: the field card turns to "Rain-damaged swath" with re-curing or bale-anyway choices; recovery: each option carries an honest value estimate.
- **Raising the offer to conjure crew-days** - prevention: the strip explains popular weeks are expensive, not more available; recovery: the capacity scan shows remaining crew-days.
- **Trusting a cancelled hire to leave bales** - prevention: the cancel dialog states the penalty and that no bales exist yet; recovery: the contract card and Holdings agree afterwards.
- **A missing moisture reading shown as a dry band** - prevention: "moisture not measured" in a neutral state; recovery: the wizard offers to wait for the next reading and keeps the warning on the receipt.
- **The hire read as the baling** - prevention: the receipt says "hay not baled yet" with the next action; recovery: the hand-off chip deep-links to the bale action.

## Emotional experience and pacing

- **Before:** weather-watch tension - the hay is down and the sky is deciding.
- **During:** a real gamble made legible by the moisture dial and the rain ribbon.
- **After:** satisfaction with good bales, or an honest explanation when the grade drops.
- **Peak and ending:** the bale-quality report is the peak; the feed lot in Holdings is the ending. Remove the false comfort that a paid crew equals perfect feed.

## Juice and feedback moments

- **Curing bar advances** (level 1): the dial and bar update with a "dry days remaining" label; reduced motion: static bar; sound: none.
- **Booking confirmed** (level 2): the contract card shows the week and "curing risk: yours"; reduced motion: static card; sound: calendar stamp, opt-in.
- **Bale report** (level 3): the bale count counts up and the grade stamp settles with the herd value; reduced motion: final values with a highlight; sound: twine snap, opt-in.
- **Rain during curing** (level 2): the field card flips to amber, not alarm red; reduced motion: instant flip; sound: none.

## Open questions

- Does the moisture band make sense to a student before they see a spoiled bale, or only after?
- Should the wizard block a clearly wet swath or always allow the mistake with a warning?
- Is the feed-value estimate trustworthy enough to show, or should it stay a range?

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

- Hay-curing, moisture and spoilage math, and whether a baling hire produces real feed inventory, are engine-owned; the UX can only promise that whatever happens is shown honestly.
- Detailed hay-quality grading and its effect on livestock performance need core forage work; this prompt asks for a readable report, not a new nutrition model.
- Weather forecast precision is a simulation dependency; the UI must show uncertainty rather than pretend to certainty.
