# Dry bean sclerotinia - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your dry beans are closing canopy in cool, damp weather, and you know white mould is waiting. You are the grower walking the rows, weighing a $32/acre spray that only works about 60% of the time against a disease that can cost a quarter of the crop - and that you may only fully see at harvest.

## Goals

- Make wet, cool canopy conditions the visible driver on dry beans and sunflowers.
- Show that sclerotinia is also settled at crop completion/harvest, so the story does not end at scouting.
- Set honest expectations for 60% efficacy and a 25% maximum loss.
- Respect the spray window and PHI.
- Let resistance accumulate.
- Keep the 380 degree-day band advisory.

## Where it appears

- **Guided Farm:** dry bean / sunflower field card "Sclerotinia" chip; damp-canopy banner; Inbox "Cool wet spell - white mould risk"; Plan-queue "Scout beans" / "Fungicide pass"; harvest card "Sclerotinia at completion"; suggestion "Inspect before you sell"; journal.
- **Manual:** More Tools -> Crop protection; scout form; spray work order; harvest inspection; pest encyclopedia; field history.
- **AI cockpit:** wetness/canopy chart, pressure curve, threshold, treatment trace, harvest-time attribution, resistance state.

## Core loop

1. **Notice** damp weather or a scout note.
2. **Inspect** canopy, wetness, stage, pressure and threshold.
3. **Choose** spray at $32/acre, rotate mode, or wait.
4. **Confirm** with cost, window, PHI, efficacy and resistance.
5. **See** the in-season response.
6. **Harvest** and read the completion-time disease level and grade loss.
7. **Review** the economics with the honest 60% number.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Pressure, canopy, stage, stem signs |
| Read profile | Disease chip -> Details | - | Hosts, wetness, $32/acre, 60% efficacy, 25% max loss |
| Spray | Drawer -> Treat | Field, mode, acres | Work order; $32/acre charged |
| Inspect at harvest | Harvest card -> Inspect | Lot | Completion-time disease level |
| Set alert | Drawer -> Bell | Wetness or stage | Inbox alert |
| Sell | Market -> Sell | Lot, quantity | Settled grade at every outlet |

## Screens and panels

- **Canopy risk card:** canopy density, wetness hours, temperature, plain risk sentence.
- **Pressure gauge** with threshold and advisory forecast ghost.
- **Efficacy honesty panel:** "About 60 of 100 pressure points are controlled - residual risk remains."
- **Treatment compare:** Spray ($32/acre, 60%, resistance +), Rotate, Wait (up to 25% loss).
- **Harvest inspection card:** stem symptoms, sclerotia found, grade deduction.
- **Resistance meter.**

## Feedback and consequences

- **Before:** $32 x acres, window, PHI, resistance and loss-avoided range.
- **After:** pressure delta, ledger, journal.
- **At harvest:** "Sclerotinia reduced grade on this lot" with the settled number.
- **No overclaim:** treated does not mean safe.
- **Advisory band** never money.
- **Sale:** loss follows the lot everywhere.

## Progression and unlocks

- Basic scouting/spray from the first dry bean or sunflower season.
- Harvest-inspection detail after the first affected lot.
- Resistance management after a repeated spray.
- Mastery: a profitable season with low resistance and a documented treated-versus-untreated comparison where supported.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "The crop is past the vulnerable stage." | Plan earlier next season |
| No cash | "The spray needs $1,280; you have $500." | Sell, borrow, spray fewer acres |
| PHI blocked | "Too close to harvest." | Harvest and inspect |
| Weather-washed | "Rain reduced the protectant." | Re-apply inside the window |
| Harvest outbreak | "Sclerotinia found at completion." | Sell at settled grade; plan next year |
| Duplicate | "Already treated - no double charge." | Field history |
| Forged efficacy | No efficacy field | Read-only profile |

## Workers and automation

- Scouting crew; agronomist canopy-risk summary.
- Automation: wetness alert, "queue spray for approval", harvest-inspection reminder.
- No auto-spray.

## Accessibility and comfort

- Keyboard path through canopy card, gauge and confirm.
- Status uses icon + word + color.
- Units: hours, $, acres, bu, days.
- Reduced motion; screen-reader chart summaries.
- Harvest result announced as text.

## Acceptance criteria

- [ ] A student understands the 60% efficacy and 25% maximum loss.
- [ ] Damp canopy conditions visibly raise risk on both host crops.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease reaches grade and sale.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit attributes completion-time loss correctly.

## Core dependencies (out of scope)

- Pressure math, the harvest-time sclerotinia path, wetness thresholds.
- Degree-day band (advisory-only today), threshold formula, resistance constants.
- Grade-loss settlement at each outlet.
