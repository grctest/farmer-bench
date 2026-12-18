# Custom spraying - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-02-custom-spraying.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with no material movement since the previous audit: the spray tool still exists with a partly curated form, the pest desk now carries a full crop-protection label catalog (max rate, wind cap, PHI, REI, rainfast, buffer, stage window), the sprayer-hygiene card carries pollinator notices and bloom alerts, the field risk strip flags a bloom-spray bee hazard, and the weather strip publishes a spray work-window verdict. But the two-step "book the crew, then apply the spray" relationship is still never shown as a task, there is no gate checklist before submission, no persistent Apply task after a booking, no application receipt listing the gates, no hive proximity, no certification or calibration gate in the spray form, and the booking and the spray are not linked anywhere in the UI. The `enablingApplied` flag the engine projects on a booking is not read by any frontend component.

## What the prompt asks for

- Make the enabling-tool relationship unmistakable: hiring a spray crew secures capacity; it does not spray the field. The player must book a window and then run the application.
- Let the player discover the service, read the eight-week quotes (900¢/acre base, peak week 16, capped at 2,250¢/acre), scan nine weeks ahead and book a field in phase M/A/E.
- Keep the real application gates in front of the player: product label, PHI/REI, applicator certification, calibration, wind, humidity/leaf wetness and pollinator hazard.
- Show capacity, reputation (0.8-1.2x), locked cost and the 25% cancellation penalty honestly.
- Never let a paid booking become a dead end: after the booking, the "Apply spray" task is always visible with its window.
- Guided Farm: a "Pest pressure in Field 2" card whose flow is Scout -> Book crew window -> Apply spray, a two-step checklist, and a warning card when the player tries to spray without a booked crew.
- Screens: the two-step task card, contractor market card, quote chart and capacity calendar, booking dialog, spray planner (product picker with label summary, rate calculator, PHI/REI countdown, weather panel, pollinator card with hive proximity, applicator certification, calibration, final review), application receipt, and a blocked-application panel naming the exact gate and next valid action.
- Feedback: before booking, quote, total, penalty, capacity and the sentence "This books a crew. You will still need to apply the spray."; after booking, a persistent Apply task with the window and field plus a journal line; before application, a full gate checklist with green/amber/red states and text reasons; after application, one ledger post, the booking consumed, pest/disease movement and the standing gain.
- Spraying without a booking shows "Book a spray crew first" and links to the market without charging; booking twice shows the existing window instead of a second form.
- In-dialog receipts: the application receipt lists each gate and its value (label, PHI/REI date, wind, humidity, pollinator buffer), the booking consumed, pest/disease change, one ledger post and the standing change; a refusal keeps the booking.
- Accessibility: text states ("Done", "Next", "Blocked: no booking") not colour alone, gate states as icon + label + reason in a real list, weather values with units and ranges, keyboard focus across panels, chart data tables, reduced motion, a 360 px stack with 44 px Book/Apply targets, axe-clean with the planner open, and a gate announced as "Pollinator buffer - amber - hive 120 metres from field, minimum 60 metres".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray tool with bounded form | yes | yes | no | `spray_field` card `action-catalog.ts:234-242`; curated fields `action-fields.ts:565-577` (rate L/ac, water volume, nozzle); product category `:1378` |
| Two-step relationship (hire secures capacity, spray applies) stated to the player | no | no | no | stated only in the tool description `hire-contractor.ts:208`; the market card says "Reserve custom crew capacity for a field operation" `action-catalog.ts:757-758` |
| Persistent Apply task after booking | no | no | no | no task or suggestion links a booking to `spray_field`; `tutorial.ts:119-139` has no spray objective; the only spray suggestions are sprayer hygiene `suggestions.ts:324-349` |
| Product label summary in the planner | partial | partial | no | `ProtectionLabelCatalogPanel` is in the pest desk, not the spray dialog (`pest-desk.tsx:1968-2092`, rendered `:344`) |
| PHI/REI shown as an earliest date | partial | partial | no | label catalog lists `PHI 7 d` / `REI h` (`pest-desk.tsx:1996-1997`); stage-window facts `:1860-1880`; the spray form has no PHI/REI field |
| Wind, humidity, leaf wetness with ranges | partial | partial | no | spray work-window verdict `weather-strip.tsx:154-170`; the spray dialog carries no values or ranges |
| Pollinator hazard with hive proximity | partial | partial | no | pollinator notices and bloom alerts `sprayer-hygiene-card.tsx:298-330`; bloom risk on a pest record `pest-desk.tsx:1591`; field risk chip `crop-plan.ts:286-312`; no hive distance or buffer |
| Applicator certification line | no | partial | no | certification ledger `crew-plan.ts:813-850`; no gate in the spray dialog |
| Calibration status | no | partial | no | machine care lives in the equipment desk; the engine refusal exists (`language.ts:932`) but no pre-submit gate |
| Final review / deal visible before commitment | partial | partial | no | generic preview stage `action-dialog.tsx:470-589` |
| Application receipt listing gates | no | no | no | generic receipt stage `action-dialog.tsx:492-505` has no gate list |
| Booking consumed and pest/disease change shown | no | no | no | `enablingApplied` is projected (`protocol.ts:1705`; `observe-views.ts:5496-5503`) and never read in the frontend |
| Refusal keeps the booking and names the gate | partial | partial | no | spray refusal copy `language.ts:932-934`; no booking-retention guarantee in the UI |
| Double-booking prevented visibly | no | no | no | no existing-window check in the wizard or the hire form; only the engine refusal `language.ts:1026` |
| Quote, total, penalty, capacity previewed | yes | yes | no | quote table `contractor-desk.tsx:505-620`; wizard ticket and 25% note `contractor-booking-wizard.tsx:114-146` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- None of the previous report's eight gaps is fixed; each is re-verified below with current evidence.
- The two-step lesson is only in the engine's tool description (`hire-contractor.ts:208`); no player surface says hiring a crew does not spray the field.
- No linkage between a spray booking and `spray_field`: no task, no prefill of the booked week or field, no consumption on application (`enablingApplied` unread).
- The spray dialog asks for rate, water volume and nozzle (`action-fields.ts:565-577`) but shows no label, PHI/REI date, wind, humidity, pollinator buffer or certification before submit.
- Gate information is scattered across the pest desk (`pest-desk.tsx:1860-1880`, `:1968-2092`), the sprayer-hygiene card (`sprayer-hygiene-card.tsx:298-330`), the field risk strip (`crop-plan.ts:286-312`) and the weather strip (`weather-strip.tsx:154-170`); the planner never joins them for the chosen field and product.
- A red gate blocks Submit only after the refusal, as an error code sentence (`language.ts:932-934`), not as a pre-submit checklist.
- No pollinator card with hive proximity in the spray form; the bloom hazard is on other desks and carries no distance.
- No calibration or applicator-certification gate visible at application time.
- No application receipt with the gates that passed; the booking-consumed fact is not shown.
- No "Book a spray crew first" link from a spray attempt, and no double-booking guard.
- (new) The pest desk's label catalog has grown into a real product picker with max rate, wind cap, PHI/REI/rainfast/buffer and stage window (`pest-desk.tsx:1968-2092`) - the spray form still shows none of it, so the richest gate data in the app is one desk away from the decision it governs.
- (new) The field risk strip now names a bee hazard at bloom (`crop-plan.ts:286-312`) and a pest record flags `bloomSprayHiveRisk` (`pest-desk.tsx:1591`), but neither carries hive distance, so the prompt's "hive 120 metres, minimum 60" announcement has no data source.
- (new) The contractor booking already projects `enablingTool` and `nextEnablingTool` for spray bookings (`protocol.ts:1708-1711`; `observe-views.ts:5489-5490`) and the frontend renders neither.

## Proposed UX

- **Two-step task card** in Guided Farm and at the top of the contractor desk: `1 Book crew window [Done] -> 2 Apply spray [Next: week 30, Field 2]`. Step 2 is disabled with the reason `Blocked: no booking` until step 1 completes, and after booking it stays pinned with the window and field.
- **Spray planner** as a labelled panel sequence, not one long form: Product (picker with a one-line label summary from the same catalog the pest desk uses), Rate (bounded to the label range with L/ac), Timing (PHI/REI as `Earliest harvest day 18 (PHI 7 days)`), Weather (wind, humidity, leaf wetness, rain forecast as value + acceptable range), Pollinators (`hive 120 m from field, minimum 60 m`), Certification and calibration lines, then Review.
- **Gate checklist** with icon + label + reason for each gate, `green/amber/red` plus words; a red row links to its fix (`change product`, `wait for wind`, `log certification`, `book another week`). Submit stays enabled but the review explains the block, or Submit is disabled with the same visible reason.
- **Booking dialog** repeats `This books a crew. You will still need to apply the spray.` beside the confirm, and a booking receipt names the week, field, crew-days and locked cost.
- **Application receipt**: each gate and its value, the booking consumed, the pest/disease change, the single ledger post and the standing change; a refused application keeps the booking and shows the failed gate.
- **Primary flow:** scout a pest -> open the pest desk -> `Book crew window` -> read the quote and capacity -> confirm the booking -> follow the pinned task to the planner -> satisfy each gate -> review -> submit -> read the receipt.

## Data and server needs

- A booking-to-application link in the projection: booking id, field, week, and `nextEnablingTool` - the engine already names `spray_field` and the fields are already projected (`protocol.ts:1708-1711`); the UI needs to read them.
- Product label data for the chosen product in the spray form: PHI days, REI, rate range, pollinator caution, and an earliest-date calculation the UI can display (the catalog exists in the pest desk view).
- Field-level pollinator and hive proximity plus the buffer rule, not only a boolean bloom hazard (`crop-plan.ts:286-312`).
- Weather values (wind, humidity, leaf wetness, rain) with acceptable ranges for the day of application, not only a work-window verdict (`weather-strip.tsx:154-170`).
- Applicator certification and sprayer calibration status per operator and machine.
- Gate results in the application response so the receipt can list what passed.

## Accessibility

- The two-step card uses text states ("Done", "Next", "Blocked: no booking"), never colour alone.
- Gate rows are a real list with headings: icon + label + reason + fix link; `aria-describedby` ties each row to its field.
- Weather values carry units and ranges (`wind 12 km/h, acceptable under 15`).
- The planner is keyboard operable with focus moved to the first red gate on submit and returned to the task card on close.
- Charts and the quote table have data-table alternatives (`contractor-desk.tsx:505-620`); reduced motion removes transitions.
- At 360 px each gate is a labelled row and the panels stack with no horizontal overflow; Book crew and Apply spray stay 44 px targets.
- Axe must be clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a pest or disease and knows a spray needs a product and a window.
- **Likely misconception:** "booking the spray crew sprays the field." The two-step card says it plainly: hiring secures capacity, then the player runs the application.
- **First success:** book a crew window, then complete the Apply task with every gate green and see the pest/disease state move.
- **Teaching order:** why a spray is needed -> booking capacity -> reading label and weather gates -> submitting the application.
- **Safe practice:** the gate checklist shows green/amber/red before submission, so a student can fix a red gate without spending anything.

## Usability risks

- **Stopping after booking** - prevention: the Apply task persists with field and window; recovery: the task links straight to the planner and the booking stays until used.
- **Submitting with a PHI/REI violation** - prevention: the gate shows the product interval and the earliest date; recovery: the planner names the failing gate and keeps the booking for another product or date.
- **Spraying a blooming field near hives** - prevention: the pollinator card shows hive proximity before submit; recovery: the warning offers a low-drift window or another product.
- **Double-booking the same field** - prevention: an existing booking is shown instead of a second form; recovery: the player is sent to the existing window.
- **A red gate blocks Submit with no visible reason** - prevention: every gate row states its rule and the failing value; recovery: the row links to the fix.
- **The PHI is read as safe because the spray happened today** - prevention: the countdown reads `Earliest harvest day 18 (PHI 7 days)` and harvest stays blocked until then; recovery: the planner keeps the booking for another product or date.

## Emotional experience and pacing

- **Before:** responsibility - a pest is spreading and a spray is a real decision.
- **During:** careful checklist work at the planner, where each gate is a reason, not a colour.
- **After:** competence when the receipt shows the gates that passed and the treatment result.
- **Peak and ending:** the moment all gates turn green before submission is the peak; the application receipt is the ending. Remove any feeling that a booking alone solved the problem.

## Juice and feedback moments

- **Two-step progress** (level 1): step 1 checks off and step 2 enables with its reason; reduced motion: same text states; sound: none.
- **Gate checklist** (level 1): each gate flips with an icon, label and reason; reduced motion: same; sound: none.
- **Application receipt** (level 2, Guided Farm; level 1 Manual): the receipt lists passed gates, the booking is consumed and the cost posts once; reduced motion: final receipt with a highlight; sound: soft spray hiss, opt-in.
- **Pollinator hazard** (level 1): the hive marker pulses once in amber with the hazard text before submit; reduced motion: static amber card; sound: none.

## Open questions

- Do students book a crew and then wander off, or is the persistent task enough?
- Is the gate checklist (up to eight gates) too heavy before the first spray, and should it collapse to the three blocking gates?
- Should a missed window refund part of the booking, and does the current copy make that clear?

## Acceptance criteria

- [ ] A student understands that hiring a crew does not spray the field.
- [ ] The Apply spray task is always visible and linked after a booking.
- [ ] The label, PHI/REI, weather and pollinator gates are explained with values before submission.
- [ ] The cost is posted once and the settlement shows the application, not just the booking.
- [ ] The quote, total and cancellation penalty are previewed.
- [ ] Every block names the exact gate and a next action.
- [ ] Standing changes are shown when published and the capacity multiplier is explained.
- [ ] Field, week, offer, product and rate are pickered or bounded with units and defaults; weather gates show values and ranges.
- [ ] The application ends in an in-dialog receipt with each gate's value, the booking consumed and one ledger post; a refusal keeps the booking.
- [ ] Every blocked gate names its rule, the failing value and a next valid action - never a bare disabled Submit.
- [ ] PHI/REI is shown as an earliest date, not a duration the player must compute.
- [ ] At 360 px the planner does not overflow, and axe is clean with the planner open.

## Core dependencies (out of scope)

- Crew pools, quote curves, reputation and settlement are core-owned; the UI reads the published market.
- Label, residue, weather and pollinator rules are engine-owned; the UI presents their decisions and never bypasses them.
- Certification and calibration rules are engine mechanics; the UI can only display their status.
