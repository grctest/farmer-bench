# Herd-work-day farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/54-herd-work-day-farmer.md`. Focus: the Guided Farm experience of muster days - booking hoof-trim, weigh and FEC-directed drench sessions, reading real weights and keeping the vaccine fridge cold.

## Player fantasy

You are a stockperson with a yard, a race, a scale and a dog. Your best days are muster days: the mob comes in, the gate closes, and you learn the truth about your herd one animal at a time - who is heavy, who is lame, who needs drenching and who does not. You trust the egg count, not the habit. You keep the vaccine cold because you know a warm dose is money thrown away. You want to feel the honest, physical rhythm of handling animals, and the satisfaction of a session that ran well and told you something real.

## Goals

- **Read the state**: booked sessions, weights, condition trends, drench history, resistance, fridge temperature and efficacy, and the next session or enabling tool.
- **Book deliberately**: schedule a hoof-trim, weigh or drench day for a herd, see the price and the due day, and know whether it creates a real work order or only a muster record.
- **Weigh for truth**: run a weigh session that updates the average from the engine's reading - never from a number the player types - and see how it feeds cull and processor value.
- **Drench on evidence**: use the FEC to decide, respect product gates, track efficacy and resistance, and live with the withdrawal.
- **Protect the cold chain**: watch the fridge through power loss, see efficacy fall, and restore power.
- **Follow through**: check condition, welfare and reserves after the session, and decide what changed.
- **Close the year**: weigh and drench cycles reconciled against cost, mortality, blocked sales and NAV.

## Where it appears

- **Guided Farm:** a Cattle card and a Muster Yard screen with Sessions, Weigh, Drench, Fridge, Condition and History tabs; a session queue card; suggestion cards ("FEC is high in Mob 3 - drench day suggested"); journal lines and inbox results.
- **Manual:** the herd-work tool group (`manage_herd_work`, `track_condition`) plus herd status, with herd and session pickers - brief here.
- **AI cockpit:** a session view of calls, seeded results, fridge state and rejected-call codes - brief here.

## Core loop

1. **Notice** the Muster card: sessions booked, next due, weight change, resistance, fridge temperature.
2. **Choose** one action: book a session, run it, drench, service power, track condition.
3. **Confirm** after a preview that names the herd, the kind, the price, the animals affected and the expected result.
4. **See** the result: the session complete, the new average weight, the FEC decision, the fridge log, the journal line.
5. **Plan** the next session or the withdrawal end on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Muster > Sessions | Herd | Sessions, weights, resistance, fridge, drench history |
| Book a session | Muster > Sessions > Book | Herd, kind (hoof trim, weigh, drench), day | Posts the price and creates the muster record |
| Weigh | Muster > Weigh | Session | Reads the seeded weight and updates the herd average |
| Hoof trim | Muster > Sessions | Session | Trims hooves with operator skill and complication risk |
| Drench | Muster > Drench | Session, product, optional FEC | Applies the drench, records treatment and withdrawal, updates resistance |
| Track condition | Muster > Condition | Start or stop | Begins or ends a body-condition series |
| Service power | Muster > Fridge | Generator, repair | Restores the fridge; the warming history stays visible |

- **Book a session:** herd and kind are pickers; the day is bounded to the open window and defaults to the next muster day; the price is shown before it posts, and the dialog states whether it creates a work order or only a muster record.
- **Drench:** the product is a picker with approval, withdrawal and dose basis on the row; the FEC reading is read-only from the record, and "skip" is a first-class choice beside "drench".
- **Weigh:** the scale readout is read-only and labelled with the sample size - there is no weight input to type into.

## Screens and panels

- **Muster header:** herd, head, average weight, condition trend, resistance meter, fridge temperature, efficacy, withdrawal chip.
- **Sessions:** a queue with kind, day, price, status (booked, active, done) and the session id; each row opens a session card with the animals and the expected work.
- **Weigh:** a scale readout with the engine's average, the sample size, the previous average and the change; the value is labeled settled for this session.
- **Drench:** the FEC reading, the product, the dose basis, efficacy, resistance before and after, withdrawal days, and the decision ("drench" or "skip - FEC below threshold").
- **Fridge:** a temperature line, excursion minutes, efficacy decay, power source and a service action; a synthetic or missing sensor is labeled.
- **Condition:** a BCS series with start and stop, a trend line and a text summary.
- **History:** every session, weight, drench and fridge event as a filterable table.
- **Empty state:** "No sessions yet. Book a weigh day to learn your herd's true weight."

## Feedback and consequences

- **Before commitment:** session price, due day, expected animals, drench product and withdrawal, power cost.
- **After commitment:** journal in plain language ("Weighed Mob 3: 62 head, 412 kg average, +8 kg since last session"), inbox with a link to the herd, cash and weight deltas.
- **Warnings:** weight falling, resistance high, fridge warm, withdrawal active, session overdue.
- **Never hide:** that a weigh reading is seeded by the engine, that a drench has a withdrawal, or that a booked session did not create a queue entry.
- **In-dialog receipt:** each session, drench and repair ends on a receipt - head, average weight, treatments, withdrawal end, cost and the charge or queue state - with a "Book another".
- **Deal visible before commitment:** the drench card shows FEC, product, withdrawal and resistance before/after; the session dialog shows price, due day and whether it will queue before the money posts.

## Progression and unlocks

- **New player:** "Book a weigh day" -> "Run a drench on FEC evidence" -> "Keep the fridge cold for a week".
- **Mid game:** hoof-trim sessions, resistance management, condition tracking.
- **Later:** multi-herd muster planning, labour scheduling, vaccine programme integration.
- **Rhythm:** muster days are punctuation in a quiet season - the UI should make the yard feel like an event.

## Failure and recovery

- "This session kind is not open for this herd." -> View sessions.
- "The fridge is at 11 C. Efficacy is falling." -> Service power.
- "No FEC is on record; the drench would be by guess" -> the decision card shows "FEC unavailable - drench would be blind" and offers a sample first.
- "This product is not approved for this species." -> Choose another product.
- "The session was charged but is not in the queue." -> the card shows the charge id and "no session booked", with a retry action; never a fake booked badge.
- "These animals are under withdrawal and cannot be sold." -> View countdown.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Muster sessions require a crew and a yard; the crew panel shows who is assigned, the hours and what is skipped.
- The scale, the race and the fridge are assets with condition; a power failure is an event with a recovery path.
- The plan queue stages "muster, weigh, drench, trim, release" and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Muster card -> tab -> session -> dialog -> confirm; focus trapped and restored.
- No color-only status: resistance, fridge, withdrawal and session state each carry an icon and a word.
- Units everywhere: "head", "kg", "epg", "C", "hours", "doses".
- The weight and condition series have text summaries and table toggles.
- Reduced motion removes the scale count-up; the settled weight appears at once.
- 8th-grade copy; FEC, EPG, resistance, withdrawal, efficacy and BCS are explained on first use.
- At 360 px the session queue, drench decision and fridge card stack without horizontal overflow; buttons and steppers keep 44 px targets, and axe reports no serious/critical violations with the drench dialog open.
- The resistance meter, fridge state and withdrawal chip read as words and numbers in the accessible name, not only an icon or colour.

## Player mental model and learnability

- **Prerequisites:** animals have real weights; a drench kills worms but worms can resist; a vaccine can spoil; a session costs money and labour.
- **Likely misconception:** every animal needs drenching, and the scale is just a number. The drench card must show the FEC decision and resistance cost, and the weigh card must show how the average feeds cull and processor value.
- **First success:** weighing a mob and seeing the average update from the engine.
- **Teaching order:** book -> weigh -> read condition -> FEC -> drench -> hoof trim -> fridge -> resistance.
- **Safe practice:** practice mode with a small mob; a session can be previewed; a drench can be skipped without penalty when the FEC is low.

## Usability risks

- **The player drenches every time** - prevention: the decision card shows FEC, the threshold and the resistance cost, with "skip" as a first-class choice; recovery: resistance history explains a later failure.
- **The weight is assumed to be typed in** - prevention: the scale readout is engine-provided and read-only, labeled with the sample size; recovery: the session history compares readings.
- **A booked session that charges but does not queue is invisible** - prevention: the session card shows both the charge and the queue state; recovery: retry or cancel with a support link.
- **The fridge looks fine without a real reading** - prevention: the fridge card labels its source and says "not measured" when there is no sensor; recovery: install or service.
- **Trust risk - resistance rises silently** - prevention: every drench shows the resistance before and after; recovery: the resistance chart and product suggestions.
- **A charged session with no queue entry is hidden** - prevention: the card shows both the charge and the queue state, "charged, not queued"; recovery: retry or cancel with a support link.
- **The fridge reads as healthy with no sensor** - prevention: "not measured" with the source named; recovery: install or service.

## Emotional experience and pacing

- **Before:** the anticipation of a muster - animals to handle, a crew to coordinate.
- **During:** focused, physical work with small revelations - a heavy animal, a lame one, a high egg count.
- **After:** satisfaction when the numbers are honest; a lesson when resistance or a warm fridge bites.
- **Peak and ending:** the first weigh day that changes a sale decision is the peak; the year-end muster recap is the ending. Remove the feeling of blind routine: every session must tell you something.

## Juice and feedback moments

- **Weigh session complete** (level 2): the scale settles and the average ticks to the engine value; reduced motion: final number; sound: a soft scale tick, opt-in.
- **Drench decided** (level 2): the FEC band and the decision stamp appear together; reduced motion: static stamp; sound: none.
- **Fridge saved** (level 3): the temperature line returns to range and the efficacy chip stops falling; reduced motion: static line; sound: one warm generator note, opt-in.
- **Muster day done** (level 3): the session card closes with head, average weight and treatments; reduced motion: static card; sound: a gate latch, opt-in.

## Open questions

- Should the player ever choose drench against a low FEC, and how does the game make the resistance cost legible before it is too late?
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
- [ ] A drench without FEC is labeled as a blind decision.
- [ ] The fridge shows temperature, excursion time, efficacy and the power action.
- [ ] A charge without a queued session is surfaced, not hidden.
- [ ] Withdrawal propagates to every sale outlet.
- [ ] Herds, session kinds and products are pickers; no raw id or tool name appears on the Muster Yard.
- [ ] Session day is bounded and the price is shown before booking, and the card states whether it queues a work order.
- [ ] The weigh average is engine-provided and read-only, labelled with the sample size - no weight input.
- [ ] A drench shows FEC evidence (or "blind"), withdrawal and resistance before/after, and a charge without a queued session is surfaced.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the charge-without-queue surface.

## Core dependencies (out of scope)

- Seeded weigh readings, drench efficacy, resistance, vaccine efficacy decay and condition drift are engine models; the UI displays their outputs.
- Species cull weights, product approvals and prices are catalog/engine truth.
- Session scheduling, Night passes and the sale gate are engine rules; the UI surfaces the state and the reason.
- If the engine cannot confirm a fridge reading for this herd, the card says "not measured" instead of showing a perfect cold chain.
