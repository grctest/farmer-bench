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

## Acceptance criteria

- [ ] A student can see why the weather raises risk and decide without JSON.
- [ ] The preview shows $30/acre, window, PHI and resistance.
- [ ] A spray outside the window has an honest, visible outcome.
- [ ] The advisory band is never shown as money.
- [ ] Infection reaches lot grade/yield and every sale outlet.
- [ ] Resistance is visible before the next same-mode spray.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit shows wetness, pressure and the decision.

## Core dependencies (out of scope)

- Infection-pressure math, wetness thresholds, canopy and inoculum terms.
- Degree-day band (advisory-only today) and threshold formula.
- Resistance constants and settlement/harvest wiring.
