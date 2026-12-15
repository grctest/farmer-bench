# Fusarium head blight - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-05-fusarium-head-blight.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your wheat is heading and the humid forecast lands exactly on flowering - the one window that matters. You are the grower deciding whether a $24/acre fungicide pass beats the risk of bleached heads, shrunken grain and a mycotoxin dock at the elevator. This is the high-stakes, timing-is-everything disease.

## Goals

- Make the flowering window the center of the decision: treat in time or lose up to 30% of value.
- Show that wet, warm weather at flowering drives infection pressure.
- Make the consequence visible in both grain grade and a mycotoxin risk readout, because a buyer can reject or heavily discount the load.
- Respect PHI and the label window; a late spray must be honestly shown as late.
- Let resistance accumulate.
- Keep the 400 degree-day band advisory.

## Where it appears

- **Guided Farm:** wheat/barley field card "Head blight" chip; flowering-window banner; Inbox "Flowering in 3 days - humid forecast"; Plan-queue "Spray at flowering"; suggestion "Mycotoxin risk is rising - protect the head"; harvest dock card; journal.
- **Manual:** More Tools -> Crop protection; scout form; fungicide work order; grain quality inspector; pest encyclopedia; field history.
- **AI cockpit:** flowering-window timeline, wetness forecast, pressure curve, treatment trace, mycotoxin risk index, grade attribution.

## Core loop

1. **Notice** the approaching flowering stage plus a humid forecast.
2. **Inspect** stage, wetness forecast, pressure and threshold.
3. **Choose** to spray at flowering ($24/acre), wait, or accept risk.
4. **Confirm** with cost, PHI, window days and resistance.
5. **See** whether the application landed inside the flowering window.
6. **Harvest** and read grade plus mycotoxin risk.
7. **Sell** into buyers who enforce the same quality, or hold and inspect.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Stage, pressure, head symptoms |
| Read profile | Disease chip -> Details | - | Hosts, stage, wetness, $24/acre, 60% efficacy, 30% max loss |
| Spray | Drawer -> Treat | Field, mode, acres | Work order; $24/acre charged |
| Inspect grain | Holdings -> Grain inspector | Lot | Grade, test weight, mycotoxin risk |
| Set alert | Drawer -> Bell | Flowering or pressure | Inbox alert |
| Sell / hold | Market or storage | Lot, quantity | Settled quality enforced at each buyer |
| Set acres | Spray form -> Acres | Whole-number stepper, 1 to field acres, default the whole field | $24 x acres, PHI and flowering-window days preview live |
- **Picker over id:** the mode list and the buyer outlets are labelled pickers; the mycotoxin index is read-only and never typed.

## Screens and panels

- **Flowering window strip:** "pre-flower / flowering / past" with days and a forecast overlay; the safe spray window is green, the late zone red.
- **Pressure gauge** with threshold and an advisory degree-day ghost.
- **Mycotoxin risk card:** a 0-100 index with bands (Low / Watch / Elevated / High) and a sentence "Buyers may discount or reject at High."
- **Treatment compare:** Spray ($24/acre, 60%, resistance +), Rotate, Wait (risk of 30% loss).
- **Grain inspector:** grade, test weight, moisture, mycotoxin band, and each buyer's acceptance rule.
- **Resistance meter.**

## Feedback and consequences

- **Before:** $24 x acres, days to flowering, PHI, resistance delta and a loss-avoided range.
- **After:** whether the window was met; pressure delta; ledger; journal.
- **Late spray:** "Applied after flowering - protection is much lower." No silent success.
- **Harvest:** "Head blight lowered grade and raised mycotoxin risk to Elevated."
- **Sale:** a High-mycotoxin lot can be refused or deeply discounted - the same rule at every outlet.
- **Advisory band** never shown as money.
- **Receipt:** the flowering spray ends in-dialog with the window verdict and the mycotoxin implication - "Window met - head protected; mycotoxin risk Elevated -> Watch" - then $24 x acres and resistance, with "Do another field" and "Done".
- **Deal line:** Review shows flowering days, PHI and price together - "Spray 30 acres - $720 - flowering in 2 days, PHI 21" - so timing and money are one glance before commitment.

## Progression and unlocks

- Basic scouting from the first small-grain season.
- Flowering-timing detail after the first head-blight year.
- Mycotoxin and buyer rejection after the first elevated lot.
- Resistance management after repeated same-mode sprays.
- Mastery: protect flowering in a wet year, keep mycotoxin Low, and beat the untreated net.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Past flowering | "The head is no longer vulnerable at this stage." | Record it; plan the next crop |
| No cash | "The spray needs $960; you have $300." | Sell, borrow, spray fewer acres |
| PHI blocked | "Too close to harvest." | Harvest and inspect |
| Late application | "Flowering window missed - reduced protection." | Harvest and sort; learn timing |
| High mycotoxin | "Buyer rejected the lot - mycotoxin above limit." | Hold and inspect, blend only if allowed, or sell to a lower outlet |
| Duplicate | "Already treated - no double charge." | Field history |
| Forged efficacy | No efficacy input | Read-only profile |

## Workers and automation

- Scouting crew; agronomist "flowering alert" contact.
- Automation: "Alert 5 days before flowering", "Queue fungicide at flowering for approval".
- Grain inspector summary and buyer-rule explanations.
- No auto-spray; the player confirms cost, window and PHI.

## Accessibility and comfort

- Keyboard path; focus management in the window strip.
- Window status uses icon + word + color.
- Units: $, acres, bu, %, days, mycotoxin index with words.
- Reduced motion; chart tables for screen readers.
- The mycotoxin band is announced textually.
- At 360 px the flowering strip, mycotoxin card and compare stack without horizontal overflow, and the strip's day labels stay visible.
- 44 px targets on the flowering days and spray controls; axe clean with the drawer open; the late zone's accessible name is "past flowering - late", not only red.

## Player mental model and learnability

- **Prerequisites:** the student knows wheat heads at flowering and can read a forecast strip.
- **Likely misconception:** there is always time to spray. The flowering window strip turns the late zone red, and the late-spray outcome is shown as much lower protection.
- **First success:** catch the flowering banner, spray inside the window, and see the window-met result.
- **Teaching order:** flowering timing, wetness at flowering, the pressure gauge, cost and PHI, then mycotoxin and buyer rules.
- **Safe practice:** a late application is reported honestly, and the grain inspector lets the player inspect before selling.

## Usability risks

- **Missing the flowering window** - prevention: the Inbox alert "Flowering in 3 days - humid forecast" and the plan-queue spray; recovery: a late spray explains reduced protection and the next option is harvest and sort.
- **Treating mycotoxin risk as cosmetic** - prevention: the risk card says buyers may discount or reject at High; recovery: the inspector lists each buyer's acceptance rule before sale.
- **Selling a high-risk lot without knowing** - prevention: the lot card shows the mycotoxin band; recovery: hold and inspect is offered beside sell.
- **Assuming the advisory band is a loss figure** - prevention: the degree-day ghost is tagged advisory; recovery: only grade and dockage show money.
- **A "High" mycotoxin band carried by colour alone** - prevention: the band always carries its word and the buyer rule beside it; recovery: the grain inspector explains the dock before sale.
- **The spray form trapping focus after a PHI block** - prevention: the error appears at the field, Escape closes with a discard guard and focus returns to the flowering banner; recovery: the draft is kept.

## Emotional experience and pacing

- **Before:** urgency - heading wheat, humid forecast, a narrow window.
- **During:** timing pressure - spray now or accept the risk.
- **After:** relief if protected; a fair, explained dock if not.
- **Peak and ending:** the flowering spray decision is the peak; the buyer acceptance check at sale is the ending.

## Juice and feedback moments

- **Flowering banner** (level 1): the strip highlights the flowering days with text and the forecast overlay; reduced motion: static highlight; sound: none.
- **Spray at flowering** (level 2): ledger line and journal with the window-met badge; reduced motion: instant; sound: mist, opt-in.
- **Mycotoxin band change** (level 1): the index moves bands with a sentence, warm not alarm colors; reduced motion: static band; sound: none.
- **Buyer rejection** (level 2): the ticket explains the refusal and offers hold or a lower outlet; reduced motion: static; sound: none.

## Open questions

- Do students understand mycotoxin as a buyer rule rather than a yield problem?
- Is one flowering window per season enough tension, or should weather shift it?
- Should blending be offered at all if buyer rules vary?

## Acceptance criteria

- [ ] A student can time a spray to flowering and understands why timing matters.
- [ ] The preview shows $24/acre, PHI, window and resistance.
- [ ] A late or missed spray has an honest, visible consequence.
- [ ] Head blight changes grain grade and mycotoxin risk, not just a note.
- [ ] Buyer rules are consistent at every outlet and explained in plain language.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] The AI cockpit can replay the flowering decision.
- [ ] No tool name, JSON or raw index value appears on the flowering strip, mycotoxin card or receipt; the band is a word plus a number out of 100.
- [ ] Acres is bounded and defaults to the field; $/acre, $, days and % each carry units.
- [ ] Flowering days, PHI and cost are visible together on Review, and the receipt repeats the window verdict with the settled grade.
- [ ] A High-mycotoxin lot cannot be sold without the buyer rule shown; a missing test weight reads "not reported", not zero.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the late-spray message.

## Core dependencies (out of scope)

- Pressure math, flowering-stage gating, degree-day band (advisory-only today).
- Threshold formula, resistance constants.
- Mycotoxin risk index model and how grade/dockage settle at each sale outlet.
