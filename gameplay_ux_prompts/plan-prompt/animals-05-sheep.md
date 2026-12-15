# Sheep flock - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-05-sheep.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Manage a flock that gives twice a year - lambs and a wool clip - while dodging the classic sheep traps: the wrong mineral, a full fleece in fly season and a ewe that quietly goes lame.

## Goals

- Teach the sheep-specific hazards with real consequences: cattle mineral is toxic to sheep, a full fleece raises flystrike risk, and parasites need a plan.
- Make the annual shearing a highlight: one clip per year, grade A wool, a visible payday and a second-shear refusal.
- Run the breeding and lambing rhythm with a 147-day gestation and a lamb crop.
- Keep the flock's economics legible: lamb by grade, wool by grade, cull ewes.
- Reward good pasture and paddock rest over continuous grazing.

## Where it appears

- **Guided Farm:** a Sheep card on the map; a Flock detail screen; a mineral-safety alert; shearing and lambing suggestion cards.
- **Manual:** livestock tools (`buy_livestock`, ration/mineral, breeding, health, shearing, sale, pasture/manure) with the flock selected.
- **AI cockpit:** the model's mineral, drenching, shearing and breeding calls in the transcript, including any toxic-mineral rejection.

## Core loop

1. **Notice** the flock strip: head, BCS, fleece age, heat/strike risk, pasture days, lambing countdown.
2. **Choose** - rotate paddock, set hay and mineral, drench, shear, breed, lamb, sell wool/lamb/cull ewe.
3. **Confirm** with a preview: feed cost, mineral choice warning, wool clip value, lambing expectation, cull quote.
4. **See** the result: a shearing card with kg and grade, a lambing event, the journal line, the cash line.
5. **Plan** the year: the shearing date, next lambing and paddock rest in one flock calendar.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy sheep | Shop > Animals | Head (8-80) | Debits cash at the published per-head price |
| Move paddock | Flock > Grazing tab | Paddock | Rests the old paddock; continuous grazing lowers forage and condition |
| Feed hay + mineral | Flock > Feed tab | Hay, mineral type | Daily ration; **cattle mineral is refused or flagged toxic** |
| Drench (FAMACHA) | Flock > Health tab | Animals | Reduces parasite load; costs labour and medicine |
| Scrapie tag | Flock > Health tab | Animals | Required ID; untagged animals are blocked from some paths |
| Shear | Flock > Wool tab | Date | Annual clip: 3.5 kg/head grade A, provides heat relief; a second shear in the same year is refused |
| Breed ewe | Flock > Breeding tab | Ewe(s), ram | Age/BCS gate, 147-day gestation, 1.5 expected litter |
| Sell lamb / wool / cull ewe | Flock > Sell tab | Lots, buyer | Graded prices: lamb per lb, wool per lb, cull quote |
| Book shearing crew | Flock > Wool tab | Date, crew | Reserves the contractor; cost and available dates shown before confirm |

- **Control notes:** the mineral control is a two-option list with a danger pattern on the cattle mix - not a dropdown with equal styling; head count is bounded (8-80, default 8); the shear date is limited to one clip per year with the last shear date as the earliest valid default.

## Screens and panels

- **Flock header:** head, average BCS, fleece status (shorn/unshorn), heat and strike risk, lambing countdown, health.
- **Tabs:** Grazing, Feed, Health, Wool, Breeding, Sell, History.
- **Feed:** hay and mineral selectors. The mineral control is the centerpiece: "Sheep mineral" is safe; "Cattle mineral mix" carries a copper warning with the possible death toll and vet cost stated before the player can confirm.
- **Health:** FAMACHA score rows, drench action, scrapie tag status, lameness flags, copper-toxicity status card with the 28-day withdrawal countdown.
- **Wool:** fleece age, last shear year, expected clip kg and grade, "Shear now" with the heat-relief benefit, and a blocked second-shear state.
- **Breeding:** ewe rows with eligibility, ram choice, expected lambing date, and a lambing watch.
- **Sell:** lamb grade table, wool lot card, cull-ewe quote with reasons.
- **Empty state:** "No flock yet. A starter flock is 8-80 head; you will need pasture, hay and sheep mineral."

## Feedback and consequences

- **Before commitment:** mineral safety check, drench and vet cost, wool clip estimate, lamb value range, cull quote.
- **After commitment:** shearing card ("42 ewes shorn, 147 kg grade A wool, 113¢/lb"), lambing card, copper event card if it happens, journal and ledger lines.
- **Warnings:** hot humid spell with full fleece, strike risk rising, copper toxicity, parasite load high, pasture overgrazed, second shear attempted, paddock not rested.
- **Hard truth, shown plainly:** if cattle mineral is fed, the UI must show the death toll, the vet bill and the 28-day withdrawal as consequences, not a single toast.
- **The deal before the button:** the mineral dialog shows the exposed flock count, a death-toll band, the vet cost estimate and the 28-day sale block before "Feed anyway" can be pressed; the shear dialog shows the clip kg band, grade estimate and heat-relief benefit.
- **Receipt in the dialog:** shearing and wool sales end on a receipt card (heads shorn, kg, grade, price per lb, money lines) with "View wool lots", not a toast.

## Progression and unlocks

- **New player:** "Buy a flock" -> "Shear once" -> "Sell your first wool clip" -> "Lamb a ewe".
- **Mid game:** FAMACHA and breeding depth unlock after the first clip; the copper event teaches the mineral guard.
- **Later:** multi-flock management, ram genetics and the AI cockpit flock history unlock with scale.

## Failure and recovery

- "Cattle mineral mix contains copper that is toxic to sheep. Choose sheep mineral." -> "Change mineral".
- "This flock was poisoned by copper. X sheep died; a vet bill of Y was posted; sales are blocked for 28 days." -> "View withdrawal".
- "You already sheared this flock this year." -> "View wool lots".
- "Ewes must be 240 days old and BCS 2.5 to breed." -> "Feed up or wait".
- "Flystrike risk is high with a full fleece in this heat." -> "Shear or provide relief".
- Every failure remains on the flock screen until addressed.

## Workers and automation

- Drenching, shearing, tagging, feeding and paddock moves are work orders; the crew panel shows coverage and the cost of a skipped chore.
- Shearing crew can be hired as a contractor; the flock screen shows the booking and its cost.
- AI mode: the cockpit shows drench and shear timing decisions and any mineral warnings the model ignored or respected.

## Accessibility and comfort

- Keyboard path map -> flock -> tabs; the mineral warning dialog is focus-trapped and requires an explicit "Feed anyway" only if the design allows it.
- Copper danger uses icon + text + pattern, never color alone.
- Wool kg, prices and countdowns use tabular figures with units.
- Charts have text alternatives.
- Reduced motion turns off the shearing animation.
- At 360 px the copper warning's consequence list stacks without horizontal overflow and the destructive choice is not the focused default; all controls are 44 px on touch.
- Axe is clean for serious/critical issues with the copper dialog open; both mineral options have accessible names matching their visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows sheep give both meat and wool, and that a flock is bought, fed and bred.
- **Likely misconception:** all livestock minerals are interchangeable. Cattle mineral carries copper that can kill sheep, so the feed tab must treat the mineral choice as a safety decision, not a dropdown.
- **First success:** shear one flock, see the kg and grade on the shearing card and sell the wool clip.
- **Teaching order:** pasture and mineral safety, drenching and health, annual shearing, breeding and lambing, then graded sales.
- **Safe practice:** the "Buy a flock -> Shear once -> Sell wool -> Lamb a ewe" guided chain with the copper warning rehearsed before any real mineral choice.

## Usability risks

- **Feeding cattle mineral** - prevention: the copper warning with the possible death toll and vet cost appears before confirm; recovery: the copper-toxicity card shows mortality, the vet bill and the 28-day sale withdrawal.
- **Attempting a second shear** - prevention: the wool tab shows the last shear year and blocks the action; recovery: "View wool lots" leads to the existing clip.
- **Guessing flystrike risk** - prevention: heat and fleece status feed a strike-risk banner; recovery: "Shear or provide relief" is one click.
- **Trusting the wool estimate** - prevention: the clip estimate is labelled an estimate until graded; recovery: the lot card shows the settled grade and price.
- **A dangerous default in the mineral picker** - prevention: the safe sheep mineral is preselected and the cattle mix is never a default; recovery: if the player changes it, the copper warning still precedes confirm.
- **A blocked second shear with no visible reason** - prevention: the wool tab shows the last shear date and disables the button with "already shorn this year"; recovery: "View wool lots" opens the existing clip.

## Emotional experience and pacing

- **Before:** the charm of a flock and a year of small jobs.
- **During:** vigilance - heat, fleece, parasites, lambs - with one sharp fear around the mineral choice.
- **After:** the shearing payday is a clean reward; a lambing loss or copper event is a hard, explained lesson.
- **Peak and ending:** shearing day is the peak; the wool lot sale is the ending. Copper death must feel preventable, never arbitrary.

## Juice and feedback moments

- **Shearing** (level 3): the fleece comes off in one pass and the kg rolls into a grade card; reduced motion: instant kg and grade; sound: soft clipper hum, opt-in.
- **Mineral warning** (level 1): the copper dialog holds focus with the death-toll text before confirm; reduced motion: same; sound: none.
- **Lambing** (level 2): a lamb card joins the flock with weight and BCS; reduced motion: static card; sound: none.
- **Wool clip sale** (level 2): the lot card stamps grade A and the price per lb posts; reduced motion: final values; sound: none.

## Open questions

- Is one annual shearing enough of a highlight to carry a year, or does the flock need a second seasonal beat?
- How graphic should the copper-toxicity consequence be for the intended student age?
- Do players learn the copper rule from the warning, or only after losing sheep once?

## Acceptance criteria

- [ ] A student can buy, feed, shear, breed and sell without reading JSON or a tool name.
- [ ] Feeding mineral, shearing and selling have a preview; the toxic mineral choice has a hard warning.
- [ ] Wool and lamb sales appear in the journal/inbox and are inspectable.
- [ ] The second shear in a year is refused with a clear reason.
- [ ] Copper toxicity shows mortality, vet cost and withdrawal as multi-day consequences.
- [ ] Flystrike risk rises with heat and full fleece and falls after shearing.
- [ ] Ewe breeding eligibility states the age/BCS reason when blocked.
- [ ] Lamb, wool and cull-ewe sales show distinct grades and prices.
- [ ] Paddock rest is visible and continuous grazing has a cost.
- [ ] A failed action leaves the flock unchanged and names the next step.
- [ ] Every number (head, kg wool, BCS, days) is bounded, unit-labelled and defaulted; the clip kg and lamb value are labelled estimates until graded or sold.
- [ ] The mineral dialog states the exposed head, death-toll band, vet cost and 28-day withdrawal before "Feed anyway" can be pressed.
- [ ] Shearing and sales end on an in-dialog receipt and also appear in the journal/inbox.
- [ ] The copper event is a persistent multi-day card with mortality, vet bill and withdrawal countdown, not a single toast.
- [ ] A test would fail if the cattle-mineral choice stopped carrying its copper warning or if a second shear became possible.

## Core dependencies (out of scope)

- Copper toxicity thresholds, mortality, wool grades and growth curves are engine calibration.
- Lamb and wool prices and buyer grading are catalog/engine truth.
- Flystrike, parasite and heat probabilities come from engine disease and weather models.
- Shearing labour availability is a worker/contractor system detail.
