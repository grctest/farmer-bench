# Herd work day - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/54-herd-work-day-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd board already shows the vaccine fridge temperature, excursion count and efficacy, the open herd-work sessions with their day, cost and herd, and drench resistance per herd, and Manual offers schedule, weigh, trim and drench actions that the engine runs from a qualified operator with seeded weigh readings and a derived FEC; but there is no Muster Yard, no weigh readout with sample size, no FEC decision card with a skip choice, no product gate row, no resistance before/after, no condition series and no session history.

## What the prompt asks for

- Read the state: booked sessions, weights, condition trends, drench history, resistance, fridge temperature and efficacy, and the next enabling tool.
- Book deliberately: a hoof-trim, weigh or drench day with the price and due day shown, and whether it creates a work order or only a muster record.
- Weigh for truth: a weigh session that updates the average from the engine reading - never a typed number - and shows how it feeds cull and processor value.
- Drench on evidence: use the FEC to decide, respect product gates, track efficacy and resistance, and live with the withdrawal.
- Protect the cold chain: watch the fridge through a power loss, see efficacy fall, and restore power.
- Follow through: check condition, welfare and reserves after the session.
- Close the year: weigh and drench cycles reconciled against cost, mortality, blocked sales and NAV.
- Screens: Cattle card and Muster Yard with Sessions, Weigh, Drench, Fridge, Condition and History tabs; session queue card; suggestion cards; journal and inbox.
- Feedback: price, due day, expected animals, product and withdrawal, power cost before commitment; new average weight, FEC decision, fridge log and journal line after.
- Never hide that a weigh reading is seeded, that a drench has a withdrawal, or that a booked session did not create a queue entry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read sessions, fridge, efficacy and resistance | partial | partial | no | Herd work card: fridge °C, excursions, efficacy %, open sessions with day/year/cost, resistance % per herd (`animals-desk.tsx:85-171`; view `protocol.ts:3894-3904`) |
| Book a session with price, due day and queue statement | partial | partial | no | `herd-work-schedule` action with kind and day (`action-catalog.ts:1034-1042`); price is shown only after booking in the session list (`animals-desk.tsx:133-135`); no work-order versus muster statement |
| Weigh with engine average, sample size, no input | no | partial | no | `herd-work-weigh` opens the session id form (`action-catalog.ts:1045-1052`); the engine seeds the reading (`herd-work.ts:153-166`); no readout surface shows the average, sample size, previous average or change |
| Hoof trim with operator skill and complication | partial | partial | no | `herd-work-trim` (`action-catalog.ts:1054-1062`); the operator qualification refusal is in the tool (`herd-work.ts:100-130`); no skill or complication preview |
| Drench with FEC evidence, product gate, skip, withdrawal | partial | partial | no | `herd-work-drench` with a product input (`action-catalog.ts:1064-1075`); engine derives FEC from the last diagnostic and refuses without one (`herd-work.ts:40-72`, `:185-230`); the UI shows no FEC, no skip, no approval row, no withdrawal, no resistance delta |
| Cold-chain log, excursion minutes, power action | partial | partial | no | Three aggregate badges (`animals-desk.tsx:111-117`; glossary `glossary.ts:901-907`); no log, no source label, no service action (the Power panel offers generator refuel only, `power-panel.tsx:146`) |
| Condition series start/stop and trend | no | partial | no | `track_condition` exists in the engine (`animal-care.ts:912-950`); it is not in the guided catalog and no trend is displayed |
| Session history table | no | no | no | No history of sessions, weights, drenches or fridge events |
| Muster Yard with six tabs | no | no | no | Herd work is one card on the Animals desk (`animals-desk.tsx:85-171`) |
| Suggestions for FEC, fridge, overdue session | partial | partial | no | Herd-risk card for heat, bedding and withdrawal (`suggestions.ts:227-258`); nothing for a high FEC, a warm fridge or an overdue session |
| Charge without queue surfaced | no | no | no | No charge id or "no session booked" state in the UI; the session list shows only sessions that exist |
| Empty state | partial | partial | no | "No open herd-work sessions." (`animals-desk.tsx:119-121`); no "book a weigh day" teaching empty state |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Muster Yard. Herd work is a single card (`animals-desk.tsx:85-171`), not a screen with Sessions, Weigh, Drench, Fridge, Condition and History.
- No weigh readout. The engine seeds the weight and updates the herd average (`herd-work.ts:153-166`), but no surface shows the engine average, sample size, previous average or the change; the Batch tab's average weight (`animals-desk.tsx:1240-1245`) is the herd observation, not the session.
- No FEC decision card. The engine derives EPG and days since FEC (`herd-work.ts:40-72`) and refuses a blind drench, but the UI never shows the evidence, the threshold or a first-class "skip" choice.
- No product gate row: approval, withdrawal and dose basis are not shown before choosing a product (`action-catalog.ts:1072-1074`).
- No resistance before/after on a drench; resistance is a static percentage on the card (`animals-desk.tsx:140-147`).
- No fridge log, excursion minutes, reading source or power action; the card shows three aggregates only (`animals-desk.tsx:111-117`).
- No condition series controls or trend; `track_condition` is not reachable from the guided catalog.
- No session history and no queue-status column; a charge with no queued session cannot be seen.
- No withdrawal chip on the session or the muster header, so a drench's sale consequence is not visible at the yard.
- No suggestion card for a high FEC, a warm fridge or an overdue session.

## Proposed UX

- **Muster Yard** opened from the Cattle card, with six tabs - Sessions, Weigh, Drench, Fridge, Condition, History - and a header: herd picker, head, average weight, condition trend, resistance meter, fridge temperature with efficacy, withdrawal chip. Each is icon + word + number.
- **Sessions:** a queue of booked, active and done sessions with kind, day, price, status and whether it queues a work order. A booked row opens a session card with the animals and expected work. The booking dialog uses the herd and kind pickers, a day bounded to the open window and defaulted to the next muster day, the price before it posts, and one sentence stating "this creates a work order" or "this records a muster only".
- **Weigh:** a read-only scale readout with the engine average, the sample size, the previous average and the change, labelled "settled for this session". No weight input exists. A line explains how the average feeds cull and processor value.
- **Drench:** the FEC reading with its date, the threshold band, the product picker with approval, withdrawal and dose basis on each row, efficacy, resistance before and after, and the decision as two equal buttons: "Drench" and "Skip - FEC below threshold". With no FEC on record the card says "FEC unavailable - a drench would be blind" and offers a sample first.
- **Fridge:** a temperature line with excursion minutes, efficacy decay, the reading source ("barn sensor" or "not measured"), power source and a service action. A missing sensor is labelled, never drawn as a flat safe line.
- **Condition:** start/stop tracking, a BCS trend line with a text summary and a table toggle.
- **History:** every session, weight, drench and fridge event as a filterable table with a year picker.
- **Receipt:** each session, drench and repair ends on a receipt - head, average weight, treatments, withdrawal end, cost and the charge or queue state - with "Book another".
- **Primary flow:** book -> weigh -> read condition -> FEC -> drench or skip -> trim -> fridge -> resistance.
- **Empty state:** "No sessions yet. Book a weigh day to learn your herd's true weight."

## Data and server needs

- Project a session view: kind, day, price, status, work-order or muster-only flag, charge id and queue state; `HerdWorkDeskView` today carries sessions, fridge aggregates, resistance and the enabling tool (`protocol.ts:3894-3904`).
- Expose the weigh result: engine average, sample size, previous average and delta.
- Expose the FEC decision input (EPG, days since FEC, threshold) and the product gate (approval, withdrawal days, dose basis).
- Expose resistance before and after a drench, and the fridge log (samples, excursion minutes, source, power state, efficacy decay).
- Expose condition series state and the BCS trend points.
- Add a season aggregation of session cost, treatments, mortality, blocked sales and NAV.
- If no fridge sensor exists for this herd, send an explicit absent reading so the card can say "not measured".

## Accessibility

- Keyboard path: map -> Muster card -> tab -> session -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:217-230`).
- No colour-only status: resistance, fridge, withdrawal and session state each carry an icon and a word.
- Units everywhere: head, kg, epg, °C, hours, doses.
- The weight and condition series have text summaries and table toggles.
- Reduced motion removes the scale count-up; the settled weight appears at once.
- 8th-grade copy; FEC, EPG, resistance, withdrawal, efficacy and BCS are explained on first use (herd-work day at `glossary.ts:893-900`, cold chain at `:901-907`, drench resistance at `:908-915`).
- At 360 px the session queue, drench decision and fridge card stack without horizontal overflow; buttons and steppers keep 44 px targets; axe is clean with the drench dialog open.
- The resistance meter, fridge state and withdrawal chip read as words and numbers in the accessible name, not only an icon or colour.

## Player mental model and learnability

- **Prerequisites:** animals have real weights; a drench kills worms but worms can resist; a vaccine can spoil; a session costs money and labour.
- **Likely misconception:** every animal needs drenching, and the scale is just a number. The drench card must show the FEC decision and resistance cost, and the weigh card must show how the average feeds cull and processor value.
- **First success:** weighing a mob and seeing the average update from the engine.
- **Teaching order:** book -> weigh -> read condition -> FEC -> drench -> hoof trim -> fridge -> resistance.
- **Safe practice:** practice mode with a small mob; a session can be previewed; a drench can be skipped without penalty when the FEC is low.

## Usability risks

- **The player drenches every time** - prevention: the decision card shows FEC, threshold and resistance cost, with skip as a first-class choice; recovery: resistance history explains a later failure.
- **The weight is assumed to be typed in** - prevention: the readout is engine-provided, read-only and labelled with the sample size; recovery: the history compares readings.
- **A booked session that charges but does not queue is invisible** - prevention: the session card shows both the charge and the queue state; recovery: retry or cancel with a support link.
- **The fridge looks fine without a real reading** - prevention: the card names its source and says "not measured" when there is no sensor; recovery: install or service.
- **Trust risk: resistance rises silently** - prevention: every drench shows resistance before and after; recovery: the resistance chart and product suggestions.
- **A blind drench is made by habit** - prevention: "FEC unavailable - drench would be blind" with a sample-first action; recovery: the FEC record once sampled.

## Emotional experience and pacing

- **Before:** the anticipation of a muster - animals to handle, a crew to coordinate.
- **During:** focused, physical work with small revelations - a heavy animal, a lame one, a high egg count.
- **After:** satisfaction when the numbers are honest; a lesson when resistance or a warm fridge bites.
- **Peak and ending:** the first weigh day that changes a sale decision is the peak; the year-end muster recap is the ending. Remove the feeling of blind routine: every session must tell you something.

## Juice and feedback moments

- **Weigh session complete** (level 2): the scale settles and the average ticks to the engine value; reduced motion: final number; sound: a soft scale tick, opt-in.
- **Drench decided** (level 2): the FEC band and the decision stamp appear together; reduced motion: static stamp; sound: none.
- **Fridge saved** (level 3, milestone): the temperature line returns to range and the efficacy chip stops falling; reduced motion: static line; sound: one warm generator note, opt-in.
- **Muster day done** (level 3, milestone): the session card closes with head, average weight and treatments; reduced motion: static card; sound: a gate latch, opt-in.

## Open questions

- Should the player ever choose to drench against a low FEC, and how does the game make the resistance cost legible before it is too late?
- Is the weigh session a single click or a per-animal mini-interaction?
- How much of the fridge should be player-controlled - power only, or temperature settings too?
- Should resistance ever force a herd-wide failure, or stay a slow tax?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A session shows its kind, price, day and queue status before and after booking.
- [ ] Weighing updates the average from the engine and labels the sample size.
- [ ] A drench shows the FEC evidence, the product gate, the withdrawal and the resistance change.
- [ ] A drench without FEC is labelled as a blind decision.
- [ ] The fridge shows temperature, excursion time, efficacy and the power action.
- [ ] A charge without a queued session is surfaced, not hidden.
- [ ] Withdrawal propagates to every sale outlet.
- [ ] Herds, session kinds and products are pickers; no raw id or tool name appears on the Muster Yard.
- [ ] Session day is bounded and the price is shown before booking, and the card states whether it queues a work order.
- [ ] The weigh average is engine-provided and read-only, labelled with the sample size - no weight input.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the charge-without-queue surface.

## Core dependencies (out of scope)

- Seeded weigh readings, drench efficacy, resistance, vaccine efficacy decay and condition drift are engine models; the UI displays their outputs (`herd-work.ts`; `vaccine-efficacy.ts`).
- Species cull weights, product approvals and prices are catalog/engine truth.
- Session scheduling, Night passes and the sale gate are engine rules; the UI surfaces the state and the reason.
- If the engine cannot confirm a fridge reading for this herd, the card says "not measured" instead of showing a perfect cold chain.
