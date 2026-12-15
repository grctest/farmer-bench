# Consequence audit: sheep - gameplay UX prompt

> Adapted from `prompts/consequences/animals/06-sheep.md`. Focus: the Guided Farm experience of grazing neglect, parasites, copper risk, wool grade, predation and recovery in the ewe flock.

## Player fantasy

You keep a ewe flock on pasture and shear once a year. You want to feel the flock year - the mineral, the hoof check, the fleece in your hand - and the honest chain when the pasture is tired or the wrong mineral gets in: parasites, lameness, copper in the blood, a dirty clip. And recovery should be earned: rest the paddock, run the checks, switch the mineral, treat, shear late - with the wool grade and the cull price telling the truth.

## Goals

- **See the baseline:** herd ids, head, health, care ages, grazing and rest state, mineral stamps, shear year, diagnostics, quarantine and withdrawal, guardian assignments, predation controls and opening NAV.
- **Name the trigger:** overgrazing or skipped rest, a skipped hoof or parasite check, cattle mineral-mix fed to sheep, overcrowding, dirty fleece, an unshorn year, or predator pressure.
- **Feel the first effect:** health, welfare, parasite score, copper dose stamps, fleece condition and mortality debt change - visibly.
- **Watch it compound:** parasite gain, foot lameness, copper dose accumulation toward the per-head cap, health and survival decline, fleece degradation and debt accrue under clear bounds.
- **See it spread:** the lamb crop, neighbouring paddocks and herds, guardian dogs, water and fence, shared labour, buyers and processors all pay for one bad paddock.
- **Find it again after the year boundary:** unshorn years, copper stamps and withdrawal, disease, quarantine, parasite score, wool lot grade and debt survive the rollover.
- **Act on the first warning:** a flock card that names the cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- **Recover at a real cost:** graze and rest, run the hoof and parasite checks, switch to sheep-mineral, treat, cull, shear, dispose - charged once and bounded, with residual damage kept.
- **Face the buyer:** sick, copper-withdrawn or out-of-condition stock is refused or downgraded, and a dirty clip grades down at every wool outlet.
- **Reconcile:** inventory removal, cash, receivables, liabilities and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk sheep page, the pasture and rotation card, the mineral card with its copper risk check, the hoof and parasite card, the wool clip card, the predation card, and the sale gate.
- **Manual:** the livestock, mineral and sales tool groups - brief.
- **AI cockpit:** the flock view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the flock card: condition, parasite score, lameness, mineral, wool year, any alert.
2. **Choose** the next action: rotate, rest, mineral, check, treat, shear, assign a guardian.
3. **Confirm** with the cost and the expected effect - and the copper risk before any mineral change.
4. **See** the health and fleece state settle and the journal line post.
5. **Review** whether the flock recovered or the parasite and copper records still carry the damage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Graze / rest paddock | Pasture card | Paddock | Feeds the flock; rest lowers the parasite load |
| Apply mineral | Mineral card | Sheep-mineral | Corrects deficiencies; copper dose stamps accrue |
| Assess copper risk | Mineral card | Feed, head | Dry run before committing a risky dose |
| Hoof check | Health card | Flock | Grades lameness and posts the care cost |
| Parasite check | Health card | Flock | Reads the parasite score and posts the care cost |
| Vet / treat | Health card | Product, ids | Posts treatment and starts withdrawal |
| Shear wool | Wool card | Flock | Creates the `WOOL-<year>-<herdId>` clip at its fleece grade |
| Sell wool clip | Wool card | Lot, buyer | Settles at the graded price |
| Sell lamb / cull ewe | Sale gate | Head, buyer | Quote from carcass grade and history |
| Assign guardian | Predation card | Dog, herd | Links a fit, walked dog to the flock |
| Dispose | Predation card | Method | Removes the carcass and its charge |

- The mineral picker lists sheep-mineral first and shows cattle mineral-mix as copper-risky with its per-head dose; the copper risk dry run takes feed and head, bounded to the flock, and shows the dose against the cap before anything commits.
- The paddock picker lists your paddocks with residual height and rest days; shear takes no fields beyond the flock; the guardian picker lists dogs by name, fitness and walk freshness; the wool lot and buyer pickers show grade, kg and multipliers, so no wool lot id is typed.
- Hoof and parasite checks are one-tap chores with the flock preselected; a treatment product shows its withdrawal days on the option.

## Screens and panels

- **Flock header:** head, condition, health, parasite score, lameness grade, wool shear year.
- **Grazing card:** residual height, rest days, parasite load, and the next paddock.
- **Mineral card:** sheep-mineral versus cattle mineral-mix, copper dose stamps, withdrawal countdown.
- **Health board:** lameness score, parasites, quarantine, treatment log.
- **Wool clip card:** the clip id, fleece grade, kilograms and buyer multipliers.
- **Predation card:** risk by herd, guardian cover, uncollected carcasses.
- **Sale gate:** carcass grade, refusal code and release path.
- **Empty state:** "No sheep flock yet. Buy ewes from the Shop; pasture and sheep mineral are required."

## Feedback and consequences

- **Before commitment:** the copper risk assessment, the shear estimate, the sale quote and the cull value.
- **After commitment:** the parasite score, fleece grade, health and the journal line.
- **Warnings:** pasture overgrazed, rest due, hoof check overdue, parasite load rising, copper near the cap, unshorn year, predator pressure.
- **Never hide:** a downgraded clip, a copper sale block, a refused carcass, or the fact that recovery is partial.
- **Receipt:** a mineral application shows the copper stamps added and the cap remaining; a shear shows the clip id, grade and kg on a receipt; a wool sale receipt shows grade, kg and settled price; a refused carcass receipt keeps the withdrawal and the release path.
- **The deal before commitment:** the copper risk assessment is presented as a dry run before any mineral commit, and a sale shows the carcass grade, multipliers and cash after before confirm.
- **Estimates stay estimates:** wool and cull quotes are estimates until settlement, and a missing fleece weight is "not measured", not zero.

## Progression and unlocks

- **New player:** buy ewes, graze and rest, and shear one clip.
- **Mid game:** parasites, lameness, copper, mineral discipline.
- **Later:** multi-paddock rotation, guardian dogs, wool buyer standing, year-boundary carry-over.

## Failure and recovery

- "The paddock is overgrazed. Parasites are building and forage is short." -> Rotate, rest.
- "Hoof checks are overdue. Lameness is spreading through the flock." -> Hoof check.
- "You fed cattle mineral-mix. Sheep are copper-sensitive and the dose is accumulating." -> Switch to sheep-mineral, assess risk, wait out withdrawal.
- "This ewe is under a copper withdrawal: the buyer will refuse her." -> View withdrawal.
- "The fleece is dirty and matted. The clip will grade down." -> Shear, accept the grade.
- "Predators took two lambs and the guardian's walk is stale." -> Walk the dog, reassign.
- Every refusal keeps the animal or lot selected and names the next valid action.

## Workers and automation

- Grazing, checks and shearing are work orders. The crew panel shows who is assigned and what is skipped.
- A guardian dog is a working animal with its own walk and yard chores.
- The plan queue can stage: graze -> rest -> check -> mineral -> shear.

## Accessibility and comfort

- Keyboard path: flock list -> sheep page -> tab -> action -> confirm.
- Parasite, lameness, copper and withdrawal are icon + text.
- Numbers in head, kilograms, centimetres, days and dollars, tabular and with units.
- Reduced motion for the fleece and condition gauges; no flashing on a predator event.
- Plain copy for parasite load, copper toxicity, withdrawal and fleece grade, with a tooltip on first use.
- At 360 px the mineral and wool cards stack with no horizontal scroll; copper stamps read as text ("3 of 5"), not a colour band; shear and mineral buttons are 44 px.
- Axe clean on the sheep page with the mineral-risk and wool dialogs open; the "Shear" button's accessible name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** sheep graze and need rest, sheep are copper-sensitive, and wool is graded.
- **Likely misconception:** "any mineral is fine." The mineral card separates sheep-mineral from cattle mineral-mix and shows the copper stamps before you commit.
- **First success:** a rest rotation that lowers the parasite score and a clean hoof check.
- **Teaching order:** graze and rest -> hoof and parasite -> mineral and copper -> lameness -> disease -> shear and wool -> predation -> sale.
- **Safe practice:** practice mode; the copper risk check is a dry run; a sale is previewed.

## Usability risks

- **Cattle mineral is fed to sheep** - prevention: the mineral picker filters to sheep-mineral and warns before mineral-mix; recovery: assess copper risk, switch, wait out the withdrawal.
- **A dirty clip is relabeled premium** - prevention: the wool card shows the fleece grade and the buyer multiplier; recovery: shear clean and accept the downgrade.
- **An unshorn year is forgotten** - prevention: the flock header shows the shear year and a due badge; recovery: shear late and accept the lower grade.
- **Trust risk: wool and cull quotes are estimates until settlement** - prevention: label the estimate and the factors; recovery: the ticket shows the final grade.
- **The copper dry run is skipped and the wrong mineral commits** - prevention: the mineral confirm repeats the dose stamps and the withdrawal consequence until acknowledged; recovery: switch back, run the assessment, wait out the withdrawal.
- **A dirty clip is mistaken for a premium clip** - prevention: the wool card shows the grade estimate with its factors before the shear; recovery: the wool ticket shows the final grade and multiplier.

## Emotional experience and pacing

- **Before:** the calm of a flock on pasture.
- **During:** seasonal work, then a copper or predator card that raises the stakes.
- **After:** satisfaction at a good clip, or a hard cull decision.
- **Peak and ending:** shearing day is the peak; the wool ticket is the ending. Remove tedium, keep the seasonal weight.

## Juice and feedback moments

- **Shearing** (level 3): the fleece comes off and the clip weight settles; reduced motion: static clip; sound: shears, opt-in.
- **Parasite check** (level 1): the score updates; reduced motion: static score; sound: none.
- **Guardian at work** (level 2): the dog settles by the flock and the predation risk drops; reduced motion: static card; sound: one bark, opt-in.
- **Wool settles** (level 3): grade, kilograms and price land on one ticket; reduced motion: final ticket; sound: quiet.

## Open questions

- Should the player see per-ewe copper stamps or only the flock total?
- How much should a guardian dog be a creature versus a modifier?
- Should an unshorn year be a hard gate or a soft grade penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The mineral card distinguishes sheep-mineral from cattle mineral-mix and prices or blocks the wrong feed.
- [ ] Copper dose stamps and the withdrawal block reach the sale gate.
- [ ] Parasite load rises with grazing and falls with rest, visibly.
- [ ] Lameness is graded and reaches the cull and discount path.
- [ ] A dirty or late clip grades down at every wool outlet and cannot be relabeled.
- [ ] Predation losses reduce the saleable lamb count and the guardian assignment is visible.
- [ ] Records survive the year boundary.
- [ ] The mineral control separates sheep-mineral from cattle mineral-mix, and the copper risk dry run shows the dose against the cap before commit.
- [ ] Paddock, dog, wool lot and buyer fields are pickers with context; no id is typed.
- [ ] The shear receipt carries the clip id, grade and kg, and the wool sale receipt the settled price.
- [ ] The sheep page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the mineral and wool dialogs open.

## Core dependencies (out of scope)

- Grazing, parasite, copper and lameness models are engine calibration; the UI displays them.
- Wool and carcass grades, copper thresholds and buyer gates are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
