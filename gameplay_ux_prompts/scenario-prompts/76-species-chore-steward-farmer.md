# Species-chore steward farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/76-species-chore-steward-farmer.md`. Focus: the Guided Farm experience of routine chores across poultry, small ruminants and guardian dogs.

## Player fantasy

You are the steady hand of a mixed smallholding. The brooder is warm, the litter is clean, eggs are in the basket, hooves are checked, dogs get their walk. Nothing dramatic happens when you do it right - and that quiet reliability is the reward. You want to feel the rhythm of a farm that runs because you showed up.

## Goals

- **See what is due**: eligible species, registration state, due chores, intervals, costs and health effects, for every herd.
- **Register a herd**: free enrollment for the eligible species, with a clear repeat-registration message and no hidden fee.
- **Do the chore**: `check_brooder`, `manage_litter`, `collect_eggs`, `hoof_check`, `parasite_check`, `walk_guardian_dogs` - each with its interval, phase, species rule, cost and effect.
- **Make the effect real**: litter condition, brooder temperature, egg units, care stamps and health deltas that reach production, welfare, inventory or care reads.
- **Catch neglect**: litter decay, brooder expiry, missed-chore notices and neglect penalties, whether the farm is owner-run or crewed.
- **Keep predation separate**: the guardian-dog walk and predator controls change risk only through persisted state, and the opt-in predation management is its own decision.
- **Judge the year**: eggs, litter, health and care effects that change cash or NAV, with technical support reported separately from economic viability.

## Where it appears

- **Guided Farm:** the Animals desk with a Chore board; the Species card per herd; the brooder and litter panels; the egg basket; the guardian-dog walk card; the predation opt-in; the season summary.
- **Manual:** species-husbandry, predation and livestock tool groups - brief here: `get_species_status`, `register_species_detail`, `perform_species_chore`, `manage_predation`, `get_herd_status`.
- **AI cockpit:** chore calls, state effects, due-work alerts and rejected-call codes - brief here.

## Core loop

1. **Notice** the Chore board: a chore due, a brooder cooling, litter aging, a dog waiting.
2. **Choose** one chore or a registration.
3. **Confirm** after a preview of cost, labour, interval reset and expected effect.
4. **See** the result: the stamp, the state change, the eggs or the care note.
5. **Plan** the next day's chores around the intervals.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Register a herd | Species card | Herd | Enrolls the species detail for free |
| Check the brooder | Brooder panel | Herd | Adjusts warmth; resets the interval |
| Manage litter | Litter panel | Herd | Refreshes litter condition |
| Collect eggs | Egg basket | Herd | Adds egg units to inventory |
| Check hooves | Chore board | Herd | Posts a hoof check and a health note |
| Check parasites | Chore board | Herd | Posts a parasite check |
| Walk guardian dogs | Dog card | Herd | Records the walk and its control |
| Opt into predation | Predation panel | Herd | Registers predation management for the herd |
| Register a herd | Species card | Herd | A herd picker limited to eligible species; a repeat registration is disabled with "already registered" |
| Warm the brooder | Brooder panel | Herd, setting | A bounded warmth control in C with the safe band marked, the default inside it and the current temperature beside it |

## Screens and panels

- **Chore board:** one row per due chore with species icon, herd, interval, last done, cost and a primary button; overdue rows sort first.
- **Species card:** species, registered or not, chores available, and a plain line about what registration unlocks.
- **Brooder panel:** temperature with a safe band, age of the setting, and a warm-up action.
- **Litter panel:** litter condition with a decay bar and a refresh action.
- **Egg basket:** eggs by herd, dozens, and the value shown as a range when the price is an estimate.
- **Guardian-dog card:** the dog, the walk action, and what the walk protects.
- **Empty state:** "No species detail registered. Register a poultry, small-ruminant or guardian-dog herd to unlock its chores."

## Feedback and consequences

- **Before commitment:** cost, labour hours, interval reset, and the effect ("litter condition 62 -> 90").
- **After commitment:** a stamp with a date, the state change, and the inventory or care note.
- **Warnings:** brooder cooling, litter below threshold, chore overdue, dog walk overdue, predation risk rising.
- **Never hide:** the cost, the interval, or whether a stamp has a consumer. A chore that records a stamp but changes nothing must be labelled as a record-only chore rather than implying an effect.
- **In-dialog receipt:** each chore keeps its receipt in the dialog - seal, chore, herd, cost, the state change ("litter 62 -> 90") and the next due day - until the player dismisses it.
- **Deal before commitment:** the review repeats cost, labour, interval reset and expected effect on one screen, and Back keeps the herd and chore instead of returning to the board.

## Progression and unlocks

- **New player:** one poultry herd, registration, and the brooder chore.
- **Mid game:** litter and egg collection, then a small-ruminant hoof and parasite check.
- **Later:** guardian dogs, predation opt-in, and multi-species scheduling.

## Failure and recovery

- "This herd is already registered." -> the card shows what is registered and offers the chores.
- "The brooder has expired. Chicks are at risk." -> the panel leads with the warm-up action.
- "This chore is not due yet (next in 2 days)." -> the board shows the interval and the next day; a duplicate same-day call fails safely with no charge.
- "The guardian-dog walk is recorded, but this herd has no predation management registered." -> the predation panel offers the opt-in and explains that the walk alone may not reduce risk.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Chores can be assigned to crew as work orders; the panel shows who is assigned, hours and what is skipped when nobody is free.
- Owner-run and crewed farms get the same Night effects - the board says who did the chore and whether neglect penalties applied.
- Automation never hides a missed chore: the board keeps an overdue row until it is done.

## Accessibility and comfort

- Keyboard: board -> row -> confirm; species panels with arrow-key tabs; focus trapped and restored.
- No colour-only status: due, overdue, and healthy each carry an icon and a word.
- Units: eggs, dozens, degrees C, days, cents - tabular figures.
- The brooder band and litter bar have text values.
- Reduced motion removes stamp animation; sound is opt-in.
- 8th-grade copy; brooder, litter, parasite check and guardian dog explained on first use.
- At 360 px the chore board rows stack with no horizontal overflow, and chore buttons, species tabs and steppers keep 44 px targets.
- Axe reports no serious or critical violations on the chore board and panels; the species tabs are named to match their visible labels and the brooder band is text.

## Player mental model and learnability

- **Prerequisites:** animals have needs that change by species; chores are repeated on intervals; a dog can protect a flock.
- **Likely misconception:** "One chore done today covers the week." Each chore resets its own interval and the board shows the next due day. The interval must be visible on the row, and the first overdue chore must explain what it costs.
- **First success:** registering a herd and finishing its first chore with a visible effect.
- **Teaching order:** registration, then the brooder, then eggs, then litter, then a small-ruminant check, then the dog walk, then predation.
- **Safe practice:** practice farm; chores are cheap and repeatable, and a duplicate call is rejected without a charge.

## Usability risks

- **A chore is repeated on the same day and double-charged** - prevention: the row shows "done today, next in N days"; recovery: the rejection is non-destructive and the journal shows no charge.
- **A stamp is assumed to change the animal** - prevention: each chore row shows its consumer ("litter -> condition", "eggs -> inventory", "hoof -> health note") or says "record only"; recovery: the state history shows what changed.
- **The dog walk is assumed to stop predation** - prevention: the predation panel distinguishes the walk from registered controls; recovery: install a control and see the risk change.
- **Trust risk: eggs are valued at a constant that is not the live price** - prevention: the egg value is labelled as an estimate or a fixed reference; recovery: the sale price is shown when eggs are sold.
- **A chore button is disabled with no visible reason** - prevention: "not due" and "already registered" rows carry the next day or the state on their face; recovery: the row links to the interval explanation.
- **The egg value is missing and read as $0** - prevention: an unpublished price shows "value not published" with any range labelled estimate; recovery: the sale price appears when eggs are sold.

## Emotional experience and pacing

- **Before:** a calm morning list.
- **During:** a pleasant rhythm of small completed tasks, with a prickle of worry when a brooder is cooling.
- **After:** quiet pride in a board with nothing overdue.
- **Peak and ending:** the first full day with every chore done is the peak; the season summary of eggs, health and care is the ending. Remove grind: intervals should teach, not demand busywork.

## Juice and feedback moments

- **Chore stamped** (level 1): the row ticks and shows the next due day; reduced motion: static tick; sound: none.
- **Eggs collected** (level 2): the basket count rises to the settled number; reduced motion: final count; sound: soft cluck, opt-in.
- **Brooder warmed** (level 2): the temperature band moves into safe; reduced motion: static band; sound: none.
- **Guardian dog walk** (level 2): the dog card shows the walk and a gentle path line; reduced motion: static card; sound: a soft bark, opt-in.

## Open questions

- Should chores be shown per chore or per herd, once several species are registered?
- Is the guardian-dog walk better as a chore or as a predation control with a visible risk effect?
- How many repeated chores per day is teaching, and how many is grind?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every eligible species can be registered for free, and a repeat registration is explained.
- [ ] Each chore shows its interval, next due day, cost and effect before it is done.
- [ ] A duplicate same-day chore is rejected without a charge.
- [ ] A chore that only records a stamp is labelled record-only.
- [ ] Missed chores produce an observable notice and any neglect penalty on both owner-run and crewed farms.
- [ ] The guardian-dog walk and predation management are shown as separate effects on risk.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or species id appears on the chore board; herds are chosen from a labelled picker.
- [ ] Brooder warmth is bounded, unit-labelled and defaulted inside the safe band, with the current temperature beside it.
- [ ] A not-due or already-registered action is disabled with its reason and next day on its face.
- [ ] The review shows cost, labour, interval reset and effect before commitment, and each chore ends in an in-dialog receipt.
- [ ] At 360 px the board has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the chore row.

## Core dependencies (out of scope)

- Chore intervals and effects, litter and brooder state, egg value, care stamps, neglect penalties, predation risk and Night passes are engine-owned; the UI displays their results.
- The guardian-dog walk writing a control that predation risk filters out (F1) is an engine issue; the UI shows the walk as recorded but must not claim it lowers risk until the engine consumes it.
