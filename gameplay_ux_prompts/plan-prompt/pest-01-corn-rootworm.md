# Corn rootworm - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-01-corn-rootworm.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are walking your corn rows in high summer, pulling a plant and seeing the roots chewed to stubs. You have to decide whether to spend $26 an acre on a control pass now, or gamble that the pressure stays under the economic threshold. It should feel like a real scouting call with a visible ledger consequence at harvest.

## Goals

- Make rootworm pressure something the player can **see, read and act on** before it quietly eats the crop.
- Teach the economic threshold: treating early is not always right; the decision compares control cost, crop value, efficacy and maximum loss.
- Make the 550 degree-day forecast useful as a **forecast** - clearly labelled advisory, never presented as settled loss.
- Show that repeated same-mode sprays breed resistance, and that the beneficial insect community is part of the defence.
- Make the loss real: an untreated outbreak must show up in lot grade or harvested bushels and in the sale price, not only in a scouting note.
- Keep every treatment cost exact ($26/acre), posted once, and recoverable when the plan fails.

## Where it appears

- **Guided Farm:** corn field health card with a "Rootworm" problem chip; pest detail drawer; Inbox alert "Rootworm pressure crossing threshold"; Plan-queue chore "Scout corn field" / "Spray for rootworm"; suggestion card "Treat now or lose an estimated X bu?"; season journal.
- **Manual:** More Tools -> Crop protection; `scout_field` form; spray work order form; beneficial release; pest encyclopedia entry under Records; field history table.
- **AI cockpit:** pest observation feed, pressure-vs-threshold chart, treatment decision trace (cost, crop value, efficacy, max loss), resistance timeline, harvest-loss attribution.

## Core loop

1. **Notice** a scout report, a trap count or an Inbox alert for a corn field.
2. **Inspect** the field: current pressure, growth stage, the economic threshold, the stage window and the weather outlook.
3. **Compare** spraying at $26/acre against releasing beneficials, tank-mixing or waiting.
4. **Confirm** the work order with cost, application window, PHI/REI and the resistance warning shown.
5. **See** pressure fall (or a weather-washed spray fail), resistance tick up and the journal record both.
6. **Harvest** and read the grade/bushel delta attributed to rootworm.
7. **Review** the season economics: cost paid versus loss avoided, and plan next season.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout, or plan queue | Field | Fresh observation with pressure, stage, threshold |
| Read pest profile | Pest chip -> Details | - | Host crops, stage window, threshold explanation, control cost |
| Spray field | Pest drawer -> Treat, or More Tools | Field, product/mode, acreage | Work order; $26/acre charged from farm cash |
| Release beneficials | Beneficials tray -> Release | Field, species | Suppression applied to the same pressure |
| Tank-mix | Spray form -> Add partner | Two modes | Extra resistance risk warning (+0.05) shown first |
| Set alert | Pest drawer -> Bell | Threshold or stage trigger | Inbox alert when crossed |
| Inspect lot | Holdings -> Lot | Lot | Grade, yield, and any attributed loss |
| Sell crop | Market -> Sell | Lot, quantity | Sale price reflects the settled lot quality |
| Set acres | Spray form -> Acres | Whole-number stepper, 1 to field acres, default the whole field | $26 x acres, PHI days and resistance delta update before Review |
- **Picker over id:** product and mode come from labelled lists that show PHI and resistance history beside each item; no product id or chemistry code is typed, and an unavailable mode stays listed with its reason.

## Screens and panels

- **Field health card:** crop, stage, a 0-100 pressure bar, threshold marker, status word (Low / Watch / Treat / Outbreak), and a one-line "what this means".
- **Pest detail drawer:** a pressure gauge with the threshold notch; a stage-window strip showing "vulnerable now / closing in N days / too late"; a weather risk line; a "forecast band" panel explicitly tagged **Advisory forecast**, with degree-days to date and 550-degree-day maturity; costs and options.
- **Treatment compare:** three columns - Spray ($26/acre, 75% efficacy), Beneficial release (suppression, cost, resistance-safe), Wait (no cost, risk of up to 25% loss). Each column shows what it does to the pressure bar and to the resistance meter.
- **Resistance meter:** segments with plain labels ("Fresh", "Watch", "Reduced", "Resistant") and a sentence "Two same-mode sprays tripled your resistance factor."
- **Harvest attribution card:** "Rootworm cost you X bu on this lot" with the counterfactual clearly marked as an estimate, and the actual settled grade shown beside it.
- **Empty state:** "No corn fields scouted yet - scout a field to start a rootworm watch."

## Feedback and consequences

- **Before commitment:** total cost ($26 x acres), application window, days to harvest versus PHI, resistance delta, beneficial harm, and a range of loss avoided - never a guaranteed number.
- **After treatment:** pressure delta, cash ledger line, journal sentence ("Sprayed 40 acres for rootworm - $1,040, pressure 62 -> 18, resistance +1"), and a spray-window badge.
- **Weather wash:** "Rain washed the application - 40% of the control was lost." Offer re-spray with the new cost.
- **Forecast honesty:** degree-day figures carry an "advisory only" tag and never appear as cash loss; only settled grade/yield may be shown as money.
- **Harvest:** grade/bushel delta shown against the field's own prior-year or untreated baseline, clearly labelled as an estimate.
- **Sale:** the lot's quality follows it to every buyer - the same discount appears at the elevator, contract and direct outlet.
- **Receipt:** the spray ends in-dialog, not in a toast: window met or missed, $26 x acres charged once, pressure before -> after, resistance delta and loss avoided as a range - with "Do another field" and "Done".
- **Deal before commitment:** Review restates the same lines as the confirm control - "Spray 40 acres - $1,040 - window open 6 days" - so cost, round and window are read before the money moves, never for the first time on the receipt.

## Progression and unlocks

- Appears with the first corn planting; the simple pressure bar and Scout action come first.
- Economic threshold, resistance meter and beneficial release unlock after the first season or first science objective.
- Later objectives: keep rootworm below threshold for a whole season, avoid resistance growth, save more value than you spend, and compare a spray year with a beneficial year.
- Encyclopedia entries deepen as each mechanic is encountered, so new players are not flooded.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Pest outside stage window | "Rootworm pressure is dormant at this stage - spraying now would waste money." | Scout later; set a stage alert |
| Not enough cash | "A treatment needs $1,040; you have $600." | Sell a lot, draw on credit, or treat fewer acres |
| Label/PHI blocked | "This product cannot go on within 14 days of harvest." | Choose another product or harvest first |
| Weather-washed spray | "Rain inside the window reduced the treatment." | Re-spray inside the window if cash allows |
| Untreated outbreak | "Rootworm damage is now severe on this field." | Harvest and inspect; treat the next cycle |
| Duplicate treatment | "This field was already treated today - nothing was charged twice." | Review the field history |
| Forged efficacy/cost | UI never offers an efficacy or cost field | Read-only values from the pest profile |

## Workers and automation

- A scouting crew can run a weekly "Scout corn fields" duty; results land in the Inbox and field cards.
- An agronomist contact can summarise pressure, threshold and options; the player still confirms the spray.
- Optional automation: "Auto-alert when any corn field crosses threshold" and "Queue a spray work order for my approval".
- No fully automatic spraying - the player always sees cost and window before commitment.

## Accessibility and comfort

- Keyboard path: field card -> drawer -> Treat -> confirm; everything reachable without a pointer.
- Pressure uses shape, text and color together; the gauge is readable with color-vision deficiency.
- Units are consistent: $ per acre, total $, bushels, days; no raw cents.
- The degree-day chart has a text summary and reduced-motion option.
- Screen-reader labels on the gauge ("Pressure 42 of 100, threshold 55"), the resistance meter and the treatment table.
- 360 px: the drawer, treatment compare and spray form reflow to one column with no horizontal overflow, and the gauge keeps its text value.
- 44 px targets on the gauge markers, mode chips and sticky confirm; axe reports no serious/critical violations with the drawer open; the "Treat" control's accessible name matches its visible label ("Spray field"), not the tool name.

## Player mental model and learnability

- **Prerequisites:** the student can read a corn field card (stage, pressure bar) and knows a pest can cost yield.
- **Likely misconception:** any bug means spray now. The treatment compare sets $26/acre, 75% efficacy and a threshold against the wait option, so "treat because it pays" replaces "treat because bugs".
- **First success:** scout a corn field, read the pressure against the threshold, and make one decision with the cost and window shown.
- **Teaching order:** the pressure bar and Scout, the economic threshold, spray cost and window, beneficial release, then resistance.
- **Safe practice:** every rejection is specific and non-destructive, and weather-washing a spray is shown with a re-spray option rather than silently lost.

## Usability risks

- **Spraying outside the stage window** - prevention: the stage strip reads "vulnerable now / closing in N days / too late" and the drawer warns before confirm; recovery: "Set a stage alert" keeps the plan alive.
- **Treating the advisory degree-day forecast as settled loss** - prevention: the forecast band is tagged Advisory forecast and never rendered as money; recovery: only the settled harvest attribution shows bushels and dollars.
- **Ignoring resistance from repeated same-mode sprays** - prevention: the resistance meter and the +0.05 tank-mix warning appear before confirm; recovery: the treatment history shows the mode sequence.
- **Harming beneficials without knowing** - prevention: the beneficial-harm line is in the pre-commitment list; recovery: the release option applies suppression with no resistance cost.
- **"Treat" disabled with no visible reason** (no cash, wrong stage or PHI) - prevention: the control carries the blocking sentence and the shortfall in words ("Needs $1,040 - you have $600"), never a silent grey; recovery: the drawer offers Sell a lot or Treat fewer acres beside it.
- **A drawer that traps the keyboard** - prevention: Escape closes with a discard guard, Tab reaches the sticky confirm, and focus returns to the rootworm chip on the field card; recovery: the field card keeps the last scouted state so nothing is lost.

## Emotional experience and pacing

- **Before:** alertness - a field needs a look and the pressure chip is up.
- **During:** a real scouting call - read pressure, threshold, stage and weather, then weigh $26/acre against a possible loss.
- **After:** justified confidence when the spray paid, or an honest lesson when it did not.
- **Peak and ending:** the harvest attribution card - "Rootworm cost you X bu" beside the settled grade - is the ending; the decision in the drawer is the peak.

## Juice and feedback moments

- **Pressure bar response** (level 1): the bar drops after treatment with the delta stated; reduced motion: static delta; sound: none.
- **Spray work order** (level 2): the ledger line posts once and the journal sentence appears; reduced motion: instant ledger line; sound: sprayer, opt-in.
- **Resistance tick** (level 1): the meter segment advances with a plain sentence; reduced motion: same; sound: none.
- **Harvest attribution** (level 3): the attribution card counts the estimated bushel loss beside the settled grade; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does a student understand an economic threshold from one season, or does it need a worked example?
- Is the degree-day advisory useful in a single run, or only as flavor?
- How much resistance growth should one bad decision cause before the penalty is felt at harvest?

## Acceptance criteria

- [ ] A student can scout a corn field, read the rootworm pressure and threshold, and decide without reading JSON or a tool name.
- [ ] The treatment preview shows $26/acre x acres, the window, PHI and resistance risk before confirmation.
- [ ] The degree-day forecast is visibly advisory and never shown as money lost.
- [ ] Beneficial release visibly suppresses the same pressure and does not raise resistance.
- [ ] An untreated outbreak lowers harvested grade or bushels, and the lot's sale price reflects it at every outlet.
- [ ] Repeated same-mode sprays raise a visible resistance penalty.
- [ ] Every rejection is specific, non-destructive and suggests the next valid action.
- [ ] The season journal and Inbox record every pest event and can be replayed.
- [ ] The AI cockpit can explain why a treatment was or was not worth it.
- [ ] No tool name, JSON or raw internal value (`scout_field`, resistance factor, degree-day total) appears on the drawer, compare or receipt; the degree-day figure is marked advisory in words, not only by colour.
- [ ] Acres is a bounded whole number (1 to field acres) defaulting to the whole field, and the cost reads "$26 x acres" with the unit at every step.
- [ ] The Review control restates cost, round and window ("Spray 40 acres - $1,040 - window open 6 days"), and the deal block is visible before it is pressed.
- [ ] The spray ends in an in-dialog receipt with the settled pressure, cash line and resistance delta, and "Do another field" returns to a clean form.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the drawer open; a test names the blocked-stage message and the receipt stage.

## Core dependencies (out of scope)

- Exact rootworm pressure math, degree-day accumulation and the 550-degree-day band (the band is advisory-only today).
- The economic-threshold formula and where it feeds vertebrate pressure floors.
- Resistance factor constants and beneficial/wildlife suppression values.
- Whether the loss reaches lot grade and every sale outlet; the frontend must show the settled number, not assume it.
