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

## Acceptance criteria

- [ ] A student can time a spray to flowering and understands why timing matters.
- [ ] The preview shows $24/acre, PHI, window and resistance.
- [ ] A late or missed spray has an honest, visible consequence.
- [ ] Head blight changes grain grade and mycotoxin risk, not just a note.
- [ ] Buyer rules are consistent at every outlet and explained in plain language.
- [ ] The advisory band is never money.
- [ ] Resistance is visible.
- [ ] The AI cockpit can replay the flowering decision.

## Core dependencies (out of scope)

- Pressure math, flowering-stage gating, degree-day band (advisory-only today).
- Threshold formula, resistance constants.
- Mycotoxin risk index model and how grade/dockage settle at each sale outlet.
