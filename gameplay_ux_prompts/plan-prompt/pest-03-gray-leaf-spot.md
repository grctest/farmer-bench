# Gray leaf spot - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-03-gray-leaf-spot.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

It has been humid for a week. You walk the corn and see the long gray lesions climbing from the lower leaves. You are the manager reading weather and canopy together, deciding whether a $30/acre fungicide pass will protect the crop or just burn cash. The fantasy is weather-smart disease stewardship, not panic spraying.

## Goals

- Make leaf-wetness conditions and canopy density readable as the driver of infection pressure.
- Make the economic threshold and the 18% maximum loss understandable before the player spends $30/acre.
- Show a fungicide window and PHI, and make a mistimed spray a visible miss.
- Let resistance accumulate from repeated same-mode use.
- Make infection lower real corn yield/grade and follow the lot to the sale.
- Keep the 480 degree-day band honestly labelled advisory.

## Where it appears

- **Guided Farm:** corn field health card "Gray leaf spot" chip; humid-weather banner; Inbox alert "Wet canopy - disease risk rising"; Plan-queue "Scout corn" / "Fungicide pass"; suggestion "The forecast window closes in 2 days"; journal.
- **Manual:** More Tools -> Crop protection; scout form; fungicide work order; pest encyclopedia; field history; weather detail.
- **AI cockpit:** wetness-hours chart, pressure curve, threshold line, spray decision trace, resistance state, harvest-loss attribution.

## Core loop

1. **Notice** humid weather, a lesion scout or an alert.
2. **Inspect** wetness hours, canopy, stage, pressure and threshold.
3. **Decide** to spray at $30/acre, wait for a drier window, or accept the risk.
4. **Confirm** with cost, window, PHI and resistance shown.
5. **See** whether the spray landed in the window and how pressure responded.
6. **Harvest** and read grade/yield impact.
7. **Review** and plan rotation or mode changes next year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Lesion level, pressure, stage, wetness context |
| Read profile | Disease chip -> Details | - | Host, stage, wetness threshold, $30/acre, 65% efficacy, 18% max loss |
| Spray fungicide | Disease drawer -> Treat | Field, mode, acres | Work order; $30/acre charged |
| Switch mode | Spray form -> Mode | Mode | Resistance-safe choice flagged |
| Set alert | Drawer -> Bell | Wetness or pressure | Inbox alert |
| Inspect lot | Holdings -> Lot | Lot | Grade/yield and attribution |
| Sell | Market -> Sell | Lot, quantity | Settled quality priced at every outlet |
| Set acres | Fungicide form -> Acres | Whole-number stepper, 1 to field acres, default the whole field | $30 x acres, PHI days and resistance preview update live |
- **Picker over id:** the mode list shows the last-used mode and resistance history per item; wetness thresholds are read-only from the weather station, never typed.

## Screens and panels

- **Weather-driven risk card:** a 7-day strip with wetness-hours bars, canopy density, and a plain sentence "12+ wet hours favours infection".
- **Pressure gauge:** threshold notch and a forecast ghost bar tagged **Advisory**.
- **Fungicide window strip:** green "window open", amber "closing", red "closed/PHI"; each with days remaining.
- **Treatment compare:** Spray ($30/acre, 65% efficacy, resistance +), Rotate mode (slower resistance), Wait (risk up to 18% loss).
- **Resistance meter** with mode history.
- **Harvest attribution:** "Gray leaf spot cost this lot X bu - estimated", settled grade beside it.

## Feedback and consequences

- **Before:** $30 x acres, window days, PHI days, resistance delta and expected pressure reduction.
- **After:** pressure delta, whether the window was met, ledger line, journal.
- **Mistimed spray:** "Applied outside the infection window - little effect." No silent success.
- **Resistance:** "Third same-mode pass - resistance is now high; expect reduced efficacy."
- **Advisory honesty:** the degree-day band never shows dollars.
- **Sale:** the same discount at elevator, contract and direct buyer.
- **Receipt:** the fungicide confirm ends in-dialog with the window verdict first ("Applied inside the window" / "Window closed 2 days ago"), then $30 x acres, pressure before -> after and resistance delta, with "Do another field" and "Done".
- **Deal line:** Review restates the window at the moment of commitment - "Spray 40 acres - $1,200 - window closes in 2 days" - so the timing fact is visible before the money moves, not only after.

## Progression and unlocks

- Baseline scouting and spray from the first corn season.
- Wetness forecast detail unlocks with the weather station or after the first outbreak.
- Mode rotation and resistance management unlock after the first repeated spray.
- Mastery: keep gray leaf spot below threshold through a wet season, keep resistance low, and improve net margin.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "The crop is past the vulnerable stage." | Record it; plan earlier scouting |
| No cash | "Fungicide needs $1,200; you have $500." | Sell, borrow, treat fewer acres |
| PHI blocked | "Too close to harvest." | Harvest or choose another product |
| Window missed | "The infection window closed before application." | Accept, or spray for partial protection |
| Weather-washed | "Rain removed the protectant." | Re-apply if inside the window |
| Duplicate | "Already treated - no double charge." | Check history |
| Caller-forged efficacy | No efficacy field in the UI | Read-only profile |

## Workers and automation

- Scouting crew weekly duty; agronomist summary of wetness and threshold.
- Automation: "Alert when wetness hours exceed threshold", "Queue fungicide for approval when pressure crosses X".
- No auto-spray; confirmation always shows cost and window.

## Accessibility and comfort

- Keyboard path through weather strip, gauge and confirm.
- Wetness bars have text values; status uses icon + word.
- Units: hours, $, acres, bu, days.
- Reduced-motion option for the pressure animation.
- Screen-reader table view of the 7-day weather risk.
- The 7-day wetness strip stays readable at 360 px as stacked day rows with no horizontal overflow, and each bar keeps its hour value as text.
- 44 px targets on the day bars and window chips; axe reports no serious/critical violations with the drawer open; the window badge's accessible name matches its word ("Window closing - 2 days"), not only its colour.

## Player mental model and learnability

- **Prerequisites:** the student can read a weather strip and knows humidity affects a crop.
- **Likely misconception:** spraying any time protects the crop. The fungicide window strip shows open, closing and closed with the PHI zone, so timing is visible before the $30/acre pass.
- **First success:** scout after a humid week, read the wetness-hours card, and spray inside the window with the window-met badge shown.
- **Teaching order:** wetness and canopy, the pressure gauge, the threshold, the window and PHI, then resistance and rotation.
- **Safe practice:** a mistimed spray is reported honestly with a partial-protection option, and every rejection keeps the form.

## Usability risks

- **Spraying outside the infection window** - prevention: the window strip with days remaining and a warning before confirm; recovery: "Applied outside the infection window - little effect" with a re-spray option if inside PHI.
- **Confusing the advisory degree-day ghost with actual pressure** - prevention: the ghost bar is tagged Advisory; recovery: the settled pressure gauge is the decision input.
- **Repeating the same mode until efficacy collapses** - prevention: the resistance meter and the third-pass warning; recovery: mode rotation is offered in the form.
- **Assuming a sale price will ignore the disease** - prevention: the lot card shows grade attribution before sale; recovery: the same discount appears at every outlet.
- **A spray control disabled by a closed window that says nothing** - prevention: the control reads "Window closed - spray for partial protection" rather than greying out; recovery: the drawer offers Wait or Harvest beside it.
- **A missing wetness reading treated as dry** - prevention: a weather-station outage shows "wetness not reported" with the last known time; recovery: Scout re-reads the canopy and the risk sentence says the reading is stale.

## Emotional experience and pacing

- **Before:** attention - humid weather and a canopy closing.
- **During:** a weather-smart decision - read the strip, check the window, weigh $30/acre.
- **After:** confidence if the window was met; honesty if it was missed.
- **Peak and ending:** the harvest attribution beside the settled grade is the ending; the window decision is the peak.

## Juice and feedback moments

- **Window met** (level 1): a green badge with the days remaining confirms the timing; reduced motion: static badge; sound: none.
- **Fungicide work order** (level 2): ledger line and journal post once; reduced motion: instant; sound: mist, opt-in.
- **Wetness strip** (level 1): bars grow through the week with text hour values; reduced motion: static values; sound: none.

## Open questions

- Can a student infer "wet canopy favours infection" from the strip, or does it need a one-line primer?
- Should a mistimed spray be partially refundable, or is the loss the lesson?
- Is mode rotation understandable without a chemistry primer?

## Acceptance criteria

- [ ] A student can see why the weather raises risk and decide without JSON.
- [ ] The preview shows $30/acre, window, PHI and resistance.
- [ ] A spray outside the window has an honest, visible outcome.
- [ ] The advisory band is never shown as money.
- [ ] Infection reaches lot grade/yield and every sale outlet.
- [ ] Resistance is visible before the next same-mode spray.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit shows wetness, pressure and the decision.
- [ ] No tool name, JSON or raw threshold constant appears on the weather strip, window badge or receipt; the advisory ghost is labelled in words.
- [ ] Acres is bounded and defaults to the field; hours, $/acre, $ and days each carry units at every appearance.
- [ ] The window state (open / closing / closed) sits next to the Review control before commitment, and the receipt repeats it with the settled pressure.
- [ ] A stale or missing wetness value reads "not reported", never as dry hours; a disabled spray explains itself in text.
- [ ] At 360 px no horizontal overflow, axe clean with the drawer open; a test names the mistimed-spray outcome.

## Core dependencies (out of scope)

- Infection-pressure math, wetness thresholds, canopy and inoculum terms.
- Degree-day band (advisory-only today) and threshold formula.
- Resistance constants and settlement/harvest wiring.
