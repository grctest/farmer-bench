# Sheep / small-ruminant farmer (wool and lamb) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md`. Focus: the Guided Farm experience of a sheep (or goat) enterprise - wool, lamb, pasture, shearing, husbandry and predation - across a full 365-day season.

## Player fantasy

You run a flock you can hold in your head and your hands: a ram, a mob of ewes, a lambing paddock, a shearing shed, a dog at your heel. Your year turns on grass and on timing - shear before the heat, drench on the egg count, trim feet before the lameness spreads, and watch the paddock rest so the pasture comes back. You want to feel the small-ruminant rhythm: gentle, hands-on, and full of small decisions that add up to a fleece, a lamb crop and a healthy flock.

## Goals

- **Read the flock**: days to shearing, hoof and drench due dates, body condition, pasture cover, predator risk, care reasons and the next enabling action.
- **Acquire and pasture**: buy ewes, a ram, or a guardian dog, and see species, age, weight, fence and pasture capacity before the trailer arrives.
- **Run the chores**: register species detail, do hoof and parasite checks, walk the guardian dogs, and keep feed, water and copper-safe minerals right.
- **Do the procedures**: tag, castrate, trim hooves, do dental checks and dehorn - with operator skill, cost and complication risk visible.
- **Health and shearing**: FEC-test, drench on evidence, vaccinate, treat with withdrawal, and shear once a year without double-clipping the wool lot.
- **Manage predation and pasture**: install controls, dispose of dead stock, rotate paddocks within rest and residual limits, and keep stocking density honest.
- **Sell and close**: wool and lamb lots through the right outlets, a season recap of fleece, lamb crop and cost.

## Where it appears

- **Guided Farm:** a Sheep card on the farmstead map; a Flock screen with Home, Feed, Health, Wool, Pasture, Predation, Sell and History tabs; suggestion cards ("Shearing is due in 6 days - book the shed"); journal lines, inbox results and the chore list.
- **Manual:** the livestock tool group (`get_herd_status`, `get_species_status`, `get_welfare_report`, `manage_predation`) with flock, paddock and dog pickers - brief here.
- **AI cockpit:** a flock view of calls, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Sheep card: ewes, lambs, condition, wool length, pasture days, predator flag, any due chore.
2. **Choose** one honest action: feed, move, check, trim, drench, shear, treat, sell.
3. **Confirm** after a preview that names cost, affected animals, expected outcome and risk.
4. **See** the result: a journal line, updated flock and pasture gauges, cash and inventory.
5. **Plan** the next chore or the shearing date on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy sheep | Shop > Animals or Flock > Add | Species, class, head, pasture | Debits the published price, sets age and weight defaults |
| Assign pasture | Flock > Pasture | Paddock, mob | Sets grazing; rest and residual rules apply |
| Register detail | Flock > Home | Species, cohort | Enables species-specific chores and individual records |
| Species chore | Flock > Care | Chore (hoof check, parasite check, dog walk) | Records care with an interval and a cost |
| Trim / tag / castrate | Flock > Procedures | Animal, procedure, operator | Posts cost, skill and a possible complication |
| FEC test / drench | Flock > Health | Animal group, product | Reads egg count and applies drench with resistance and withdrawal |
| Shear | Flock > Wool | Mob | Creates the annual wool lot and grants heat relief |
| Vaccinate | Flock > Health | Vaccine | Writes the care record; the fridge must be cold |
| Predation control | Flock > Predation | Control type, siting | Installs a guard; permits, decay and risk apply |
| Sell | Flock > Sell | Wool lot, lamb lot, cull ewe | Posts a quote after the sale gate |

- Mob, paddock, dog and animal-group fields are pickers with head count and class beside the name ("North mob - 96 ewes"), and every quantity is a bounded whole-number control with a unit chip: head (1 to the mob size), drench dose (mL per head), paddock days (1 to the rest target), pasture cover (cm). Defaults are the suggested mob, the FEC-evidenced product and the next ready paddock; the procedure operator picker groups available and unavailable hands with the reason.

## Screens and panels

- **Flock header:** ewes, lambs, ram, average condition, wool length, pasture days, predator risk, withdrawal chip, shearing chip.
- **Home:** mob cards with class, head and condition; a housing and pasture capacity bar; a species-detail badge.
- **Care:** a chore calendar - hoof check, parasite check, dog walk - with due dates, intervals and paid costs.
- **Health:** FEC results, drench history, resistance meter, vaccine record, fridge temperature, treatment withdrawal.
- **Wool:** fleece length, shearing date, the annual clip guard, the wool lot with grade and weight, and the heat-relief chip.
- **Pasture:** paddock map with cover, rest days, residual height and stocking density; a "graze" action and a rotation warning.
- **Predation:** risk meter, installed controls, guardian dog card with condition, dead-stock disposal.
- **Sell:** wool, lamb and cull tickets with grade, micron or weight, fees and gate.
- **Empty state:** "No flock yet. The Shop sells ewes, a ram and a guardian dog; a fenced paddock is the first home."

## Feedback and consequences

- **Before commitment:** purchase price, pasture capacity, shearing date, procedure cost and complication risk, drench cost and withdrawal, sale quote and gate.
- **After commitment:** journal in plain language ("Sheared 96 ewes; 384 kg wool lot created; heat relief active for 14 days"), inbox with a link to the flock, cash and inventory deltas.
- **Warnings:** worm burden rising, resistance high, heat stress, shearing overdue, pasture below residual, predator sighting, lameness.
- **Never hide:** a withdrawal or quarantine, the reason a wool lot was not created, or whether heat relief actually applied.
- **In-dialog receipt:** a shearing, drench or sale dialog ends on a receipt stage - ewes shorn, kg of wool, lots created, withdrawal days, the cash line - with "Do another" or "View the lot", instead of closing to a toast.
- **Deal visible before commitment:** the drench dialog shows the FEC count, the resistance cost, withdrawal days and cash before -> after; the sale ticket shows grade, fees and net in the same line order as the settled receipt.

## Progression and unlocks

- **New player:** "Buy your first ewes" -> "Check hooves" -> "Shear and sell your first wool lot".
- **Mid game:** lambing, FEC-directed drenching, guardian dogs, rotation.
- **Later:** multiple mobs, a ram and breeding, premium fleece, goat variants.
- **Season shape:** shearing is the annual anchor; lambing and drenching fill the calendar; the Pasture tab is the quiet engine behind both.

## Failure and recovery

- "These sheep are under a 10-day drench withdrawal and cannot be sold." -> View countdown.
- "Pasture cover is below the residual minimum. The mob will lose condition." -> Move paddock.
- "This paddock has rested 8 of 21 days and is not ready." -> View rest.
- "Shearing was already done this year; a second clip will not create a wool lot." -> the Wool tab shows the annual gate and the last clip date.
- "The guardian dog is not on the compatible herd." -> Move the dog.
- "Copper in this mineral mix is toxic to sheep." -> Choose the sheep-safe mineral.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Chores and procedure sessions are work orders: the crew panel shows who is assigned, the hours, and what is skipped when nobody is free.
- Shearing is a shed session with a crew size and a duration; a short crew stretches the clip across days.
- The plan queue stages "muster, trim, weigh, drench" and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Sheep card -> tabs -> dialog -> confirm; focus trapped and restored.
- No color-only status: withdrawal, heat, worm burden and predator risk each carry an icon and a word.
- Units everywhere: "96 ewes", "384 kg wool", "micron", "FEC 640 epg", "cm pasture", "days rest".
- The pasture cover chart and the FEC history have text summaries and table toggles.
- Reduced motion removes the shearing and count-up animations; the numbers are final.
- 8th-grade copy; FEC, resistance, micron, residual, AU/ha and guardian dog are explained on first use.
- At 360 px the Flock tabs stay one column, the mob cards stack and the pasture map has a list view so nothing scrolls sideways; tab and dialog controls are 44 px targets, and each tab is axe-clean (no serious/critical violations) with the withdrawal chip's accessible name reading the same words as its visible label.

## Player mental model and learnability

- **Prerequisites:** sheep eat pasture; wool grows and is cut once a year; worms and feet need care; a dog can guard; pasture needs rest.
- **Likely misconception:** a drench always works and shearing can be repeated for more wool. The Health tab shows resistance rising with each drench, and the Wool tab shows the annual clip gate.
- **First success:** shearing the first mob and selling the first wool lot.
- **Teaching order:** buy -> pasture -> chores -> trim -> FEC and drench -> shear -> lambing -> predation and rotation.
- **Safe practice:** practice mode with a small flock; a drench can be previewed; a sale can be cancelled; a pasture move is reversible.

## Usability risks

- **Drenching without a FEC is read as harmless** - prevention: the drench dialog shows the egg count, the resistance cost and the withdrawal; recovery: the Health tab shows resistance over time.
- **A second shear is expected to pay** - prevention: the Wool tab shows the annual gate and the last clip; recovery: the button is disabled with the reason and the next date.
- **Heat relief is assumed after shearing** - prevention: the wool card shows whether heat relief is active or not measured; recovery: the flock condition and the journal line state the actual effect.
- **Trust risk - the wool lot weight looks settled before sale** - prevention: the lot card marks weight as measured but price as an estimate; recovery: the sale ticket shows the settled grade and net.
- **A guardian dog is assumed to be guarding the wrong mob** - prevention: the dog card names the herd it is assigned to; recovery: a one-click move with a preview.
- **The Shear button is disabled with an invisible reason** - prevention: a greyed button reads "Already shorn this year - next clip day 210", not a tooltip; recovery: the Wool tab shows the last clip date and the annual gate.
- **A missing FEC result is read as zero eggs** - prevention: with no FEC on file the drench dialog says "no egg count recorded - the resistance cost is unmeasured", never a 0 epg figure; recovery: the Health tab offers the FEC test first.

## Emotional experience and pacing

- **Before:** quiet affection for a flock and a dog, and the satisfaction of a clean paddock.
- **During:** a steady chore rhythm with small spikes - a worm count, a predator sighting, a lambing.
- **After:** pride in a fleece and a lamb crop; a pang when a ewe is culled.
- **Peak and ending:** the first shearing and wool sale is the peak; the season recap is the ending - fleece, lamb crop and cost. Remove tedium: a chore that teaches nothing should be assignable.

## Juice and feedback moments

- **Shearing** (level 3): the fleece peels off and the wool lot card settles on kg and grade; reduced motion: final numbers; sound: a soft shear buzz, opt-in.
- **Lamb born** (level 3): the lamb card appears with weight and a colostrum timer; reduced motion: static card; sound: a warm bleat, opt-in.
- **Wool sale** (level 2): the ticket lines fill and the net counts to the settled value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Predator warning** (level 2): a calm amber card with the paddock and the control action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the flock be one mob or many, and when does individual detail become worth the clicks?
- How much of the shearing shed should be a mini-session versus a single work order?
- Do guardian dogs need to be characters, or are they a control with a condition bar?
- How harsh should worm resistance be - a slow lesson or a sudden flock crash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Shearing shows the annual gate and creates one wool lot with a grade.
- [ ] A drench shows the FEC evidence, the withdrawal and the resistance cost.
- [ ] Pasture shows rest days, residual height and stocking density before grazing.
- [ ] A predator control shows permits, decay and the paddock it protects.
- [ ] A guardian dog is assigned to a specific mob and that assignment is visible.
- [ ] A copper-bearing mineral is flagged as unsafe for sheep before it is fed.
- [ ] Every sale outlet applies the same withdrawal, standstill and movement gate.
- [ ] No raw tool name, JSON or lot/animal id appears on a player surface; mob, paddock and dog pickers show human names with head counts.
- [ ] Every quantity (head, mL, cm, days) is bounded, unit-labelled and defaulted from the suggested mob, product or paddock; an absent FEC or heat-relief reading is shown as "not measured", never zero.
- [ ] The drench and sale dialogs show current state (resistance meter, withdrawal days, gate) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt, and the Flock screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: the annual shearing gate refusing a second clip, and the drench dialog showing FEC evidence, withdrawal and resistance cost.

## Core dependencies (out of scope)

- Species lifecycle baselines, wool yield, FEC and resistance, pasture growth and predation are engine models; the UI displays their outputs.
- Wool, lamb and cull prices and processor rules are catalog/engine truth.
- Chore intervals, procedure skill and the annual shearing gate are engine rules; the UI surfaces the state and the reason.
- If the engine cannot confirm heat relief after shearing, the card says "not measured" rather than claiming relief.
