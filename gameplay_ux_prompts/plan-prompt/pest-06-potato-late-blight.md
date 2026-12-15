# Potato late blight - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-06-potato-late-blight.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Warm, wet weather settles over the potato field and you know what comes next. Late blight is the disease that can take half your crop, so you are the grower watching the forecast, keeping a protectant on the canopy, and hoping the window does not close on you. This is the dramatic, high-consequence disease of the season.

## Goals

- Make late blight feel fast and dangerous, with a clear protectant window and a 50% maximum-loss stake.
- Keep the potato problem list unambiguous: one active problem card at a time, so late blight is never hidden behind a provisional disease.
- Show why the same field is not double-charged or double-counted when several potato problems could apply.
- Respect label, PHI, buffer and calibration gates for a $42/acre spray.
- Let resistance build with repeated same-mode use.
- Make yield and grade loss real at harvest and sale, and keep the 320 degree-day band advisory.

## Where it appears

- **Guided Farm:** potato field card with a single "Active problem: Late blight" card; wet-weather banner; Inbox "Late blight risk high - protect the canopy"; Plan-queue "Spray potatoes"; suggestion "The blight window opens tonight"; harvest warning; journal.
- **Manual:** More Tools -> Crop protection; scout form; spray work order; pest encyclopedia (late blight entry above provisional entries); field history.
- **AI cockpit:** pressure curve, wetness hours, first-match problem resolution, spray window, resistance state, harvest-loss attribution.

## Core loop

1. **Notice** warm wet weather or a scout lesion.
2. **Inspect** the active problem card, pressure, stage and window.
3. **Choose** a $42/acre protectant pass, a different mode, or wait.
4. **Confirm** with cost, window, PHI, buffer and resistance.
5. **See** the pressure response and whether the window was met.
6. **Harvest** and read grade/yield loss.
7. **Review** and decide whether to rotate or change chemistry.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Active problem, pressure, stage, lesions |
| Read profile | Problem card -> Details | - | Host, band, wetness, $42/acre, 70% efficacy, 50% max loss |
| Spray | Drawer -> Treat | Field, mode, acres | Work order; $42/acre charged |
| Switch mode | Spray form -> Mode | Mode | Resistance-safe option |
| Set alert | Drawer -> Bell | Wetness or pressure | Inbox alert |
| Inspect lot | Holdings -> Lot | Lot | Grade/yield and attributed loss |
| Sell | Market -> Sell | Lot, quantity | Settled quality at every outlet |
| Set acres | Spray form -> Acres | Whole-number stepper, 1 to field acres, default the whole field | $42 x acres, PHI, buffer and resistance preview live |
- **Picker over id:** the active problem comes from the field's own resolution - the player never picks a disease id - and the mode list is labelled with resistance history.

## Screens and panels

- **Single active-problem card:** one disease name, one pressure bar, one treatment history. A secondary line "Other potato risks: PVY (provisional), Blackleg (provisional)" that is clearly informational, not a second active charge.
- **Pressure gauge:** threshold notch, fast-rising trend arrow, advisory degree-day ghost.
- **Protectant window strip:** green/amber/red with hours of wetness and days to PHI.
- **Treatment compare:** Spray ($42/acre, 70%, resistance +), Rotate, Wait (risk of 50% loss).
- **Resistance meter** and mode history.
- **Harvest attribution:** "Late blight cut this lot by X bu - estimated", settled grade beside it.

## Feedback and consequences

- **Before:** $42 x acres, window, PHI, buffer, resistance and a loss-avoided range.
- **After:** pressure delta, ledger, journal, and a "window met/missed" badge.
- **No shadowing:** if two potato problems could apply, the UI shows one resolved active problem and explains "Late blight takes precedence this week."
- **No double charge:** a duplicate spray is refused with a clear message.
- **Harvest:** severe outbreak visibly lowers grade or bushels.
- **Sale:** loss follows the lot everywhere.
- **Advisory band** never money.
- **Receipt:** the protectant spray ends in-dialog with one problem named - "Sprayed 40 acres for Late blight - $1,680 - pressure 70 -> 21; window met" - and a line "PVY and blackleg: no charge", with "Do another field" and "Done".
- **Deal line:** Review names the single active problem and the price - "Late blight - spray 40 acres - $1,680, buffer 30 ft" - so precedence and cost are settled before the money moves.

## Progression and unlocks

- Basic potato scouting and spray from the first potato season.
- Provisional-disease panel appears once the encyclopedia is opened; it explains that PVY and blackleg are still being researched.
- Resistance management after the first repeat spray.
- Mastery: keep late blight below threshold in a wet year, protect grade, and stay profitable.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Out of stage | "Potatoes are past the vulnerable stage." | Plan earlier next season |
| No cash | "The spray needs $1,680; you have $700." | Sell, borrow, spray fewer acres |
| PHI/buffer blocked | "Too close to harvest, or a buffer is required." | Choose another product or harvest |
| Weather-washed | "Rain removed the protectant." | Re-apply inside the window |
| Untreated outbreak | "Late blight is severe - yield is being lost." | Harvest, inspect, plan next season |
| Duplicate | "Already treated today - no double charge." | Field history |
| Two problems claim the field | "Late blight is the active problem; provisional risks are informational." | Read the card, no extra charge |

## Workers and automation

- Scouting crew; agronomist late-blight alert; sprayer operator work order.
- Automation: wetness alert, "queue protectant spray for approval", "never treat the same field twice in a day".
- No auto-spray.

## Accessibility and comfort

- Keyboard path through problem card, gauge, window and confirm.
- Pressure uses shape + text + color; the active-problem card has one clear heading.
- Units: $, acres, bu, hours, days.
- Reduced motion; screen-reader summary of the wetness chart.
- Provisional labels are spoken as "provisional - research in progress".
- At 360 px the active-problem card, window strip and compare stack without horizontal overflow, and the provisional line stays below the active heading.
- 44 px targets on the spray and mode controls; axe clean with the drawer open; the active card's heading is the drawer's single accessible title, and the provisional line is not announced as a second active problem.

## Player mental model and learnability

- **Prerequisites:** the student has managed potatoes for a season and seen a pressure gauge.
- **Likely misconception:** several potato problems stack into several charges. The field card shows one active-problem card and a quieter informational line for PVY and blackleg.
- **First success:** scout in warm wet weather, read the single active problem, and spray inside the protectant window.
- **Teaching order:** the active-problem card, the pressure gauge and fast-rising trend, the protectant window and PHI, then resistance and first-match precedence.
- **Safe practice:** a duplicate spray is refused without a double charge, and a refusal leaves the field unchanged.

## Usability risks

- **Believing a provisional disease is also being charged** - prevention: the secondary line is labelled informational and the active card has one heading; recovery: the first-match explanation says late blight takes precedence this week.
- **Mistiming the protectant** - prevention: the window strip shows green, amber, red with days to PHI; recovery: a missed window is reported with a re-apply option inside PHI.
- **Ignoring the 50% stake** - prevention: the maximum loss appears as a risk in the treatment compare, not a promise; recovery: the harvest attribution shows the settled loss.
- **Repeating the same mode** - prevention: the resistance meter and mode history; recovery: a resistance-safe mode is flagged.
- **A disabled spray whose reason is split between PHI and buffer** - prevention: the block names the one that applies ("Buffer 30 ft required") in text; recovery: the form offers the compliant product or harvest.
- **A missing pressure reading rendered as 0** - prevention: an unscouted potato field shows "not scouted" with the last-known time; recovery: Scout refreshes before the window recommendation.

## Emotional experience and pacing

- **Before:** dread - warm wet weather and a disease that can take half the crop.
- **During:** urgency - protect the canopy before the window closes.
- **After:** relief if protected; an honest, heavy outcome if not.
- **Peak and ending:** the window-met spray is the peak; the harvest attribution is the ending.

## Juice and feedback moments

- **Protectant spray** (level 2): ledger line, journal and a window met or missed badge; reduced motion: instant badge; sound: sprayer, opt-in.
- **Pressure trend arrow** (level 1): the fast-rising arrow plus a sentence; reduced motion: static text; sound: none.
- **Active-problem card** (level 1): one clear heading with the informational line below, no extra charge; reduced motion: same; sound: none.
- **Harvest loss** (level 3): the attribution card counts the bushel loss beside the settled grade; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does first-match precedence feel fair when a provisional disease could have been the real cause?
- Is the 50% maximum loss credible enough to motivate a $42/acre spray?
- Should the player be able to switch the active problem manually if the model is wrong?

## Acceptance criteria

- [ ] A student sees one clear active potato problem and is never confused by double-counting.
- [ ] Late blight is never hidden behind a provisional disease.
- [ ] The preview shows $42/acre, window, PHI, buffer and resistance.
- [ ] A mistimed spray has an honest outcome.
- [ ] The 50% maximum loss is visible as a stake, not a guarantee.
- [ ] Loss reaches grade/yield and every outlet.
- [ ] The advisory band is never money.
- [ ] The AI cockpit explains the first-match resolution.
- [ ] No disease id, tool name or JSON appears on the active-problem card or receipt; provisional entries are always spoken as "provisional".
- [ ] Acres is bounded and defaults to the field; $/acre, hours and days carry units, and the buffer is shown in ft.
- [ ] Exactly one active problem is named on Review with the price, and the receipt states that provisional risks were not charged.
- [ ] A missing reading is "not scouted", not 0; a disabled spray names PHI or buffer in text.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the first-match precedence line.

## Core dependencies (out of scope)

- First-match ordering between potato diseases, pressure math, wetness thresholds.
- Degree-day band (advisory-only today), threshold formula, resistance constants.
- Settlement and harvest-grade wiring.
