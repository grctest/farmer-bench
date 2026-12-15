# High-input premium flower farmer (protected, irrigated, contracted stems) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/94-high-input-flower-farmer.md`. Focus: the Guided Farm experience of spending real money on protection, climate, water, pollination and cooling to grow premium stems under florist contracts - and proving each dollar reached the grade.

## Player fantasy

You are running a premium operation: a protected structure, tuned climate, irrigated and fertigated beds, busy pollinators at bloom, and stems cut to the top grade for contracted florists. Every input is a bet, and you want to see the bet pay. The fantasy is mastery of a controlled environment - you turn dials, the crop answers, and the florist takes the delivery on time.

## Goals

- **See the protected enterprise before committing capital**: covered acres, climate and humidity, bloom alerts, which crops fit, and the next enabling step.
- **Raise and place strong transplants**: a batch with a date and an expiry, planted once, with the establishment bonus visible.
- **Build protection and run the climate**: a structure that appears in NAV, a nightly vent/heat/closed regime with an energy bill, and a frost buffer you can see working.
- **Irrigate and feed on purpose**: water and fertilizer charges that change live quality and yield factors, not just a log.
- **Pollinate the bloom**: hives sited for the bloom, with a pollination factor that changes stem set or grade, and a spray-in-bloom warning.
- **Cut premium, grade, cool**: repeated cuts, a graded bunch, a cooler that costs energy and extends life.
- **Honor florist contracts**: standing, delivery windows, identity paperwork, receivables, and a settled price the player cannot type.
- **Do the payback math honestly**: a season summary that separates "supported" from "profitable" and does not claim payback without evidence.

## Where it appears

- **Guided Farm:** a Flower desk with a **Structure card** (covered acres, climate regime, energy today), **Batch cards** for transplants, an **Irrigation strip**, a **Pollination card**, a **Contracted florist** panel, and a **Payback** drawer. Suggestion cards, journal and inbox.
- **Manual:** the greenhouse, transplant, crop, apiary and specialty-market tool groups - `get_protected_structure_status`, `get_climate`, `raise_transplants`, `plant_transplants`, `manage_greenhouse`, `schedule_irrigation`, `assess_hive_siting`, `sign_specialty_contract`, `settle_specialty_contract` - as schema-driven forms. Brief here.
- **AI cockpit:** a protected-flower job view listing climate changes, irrigation, hive placement, contract actions and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Structure card and stand: climate regime, humidity, bloom stage, any heat or disease chip, and contract delivery dates.
2. **Choose** the next move: adjust climate, irrigate, fertigate, scout, release beneficials, site hives, cut, cool, or fulfill a contract.
3. **Confirm** after a preview: energy cost per night, water and fert charge, the yield or grade factor expected to change, and the delivery consequence.
4. **See** the result: climate settling, a quality delta, a new lot, an energy line, and a contract fulfilled or a standing change.
5. **Plan** the next delivery and the next cut on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the structure | Flower desk > Structure | - | Covered acres, climate regime, humidity, frost buffer, energy today |
| Raise transplants | Batch panel | Crop, cells | A dated batch with an expiry and capacity used |
| Plant transplants | Batch card > Plant | Batch, field | Consumes the batch once; establishes the stand with a bonus |
| Build protection | Structure card | Footprint, type | Posts capital and creates a NAV-bearing structure |
| Set climate | Structure card > Climate | Vent, heat, closed | Sets the nightly regime; energy posts each night |
| Irrigate | Irrigation strip | Field, amount | Water charge; moisture updates within capacity |
| Fertigate | Irrigation strip | Product, rate | Nutrient charge; live yield factor updates |
| Scout and treat | Stand > Scout | Field | Pest pressure; a spray with label and REI gates |
| Site hives | Pollination card | Field, hives | Pollination factor changes stem set or grade |
| Cut | Stand > Cut | Fraction | Mints a stem lot; stand stays open |
| Grade and cool | Grading panel | Lot | Premium grade into bunches; cooler extends life |
| Contract | Florist panel | Contract, delivery | Binds a delivery window; posts receivable or cash |

- **Pickers over ids:** batch, field, hive site, contract and delivery are chosen from named rows with context (cells and expiry, acres, bloom zone, grade and window) - a typed id is never required.
- **Bounded numbers:** vent opening and target temperature are bounded with a C unit, irrigation is capped at field capacity in mm, fertigation rate carries lb/ac and a live dollar readout, and each dialog opens on the current regime and a conservative night.

## Screens and panels

- **Structure card (always visible):** covered acres, today's regime with an icon (vent, heat, closed), indoor and outdoor temperature, humidity with a comfort band, frost buffer when relevant, and energy spend today.
- **Batch cards:** crop, sown date, cells used of capacity, days to expiry, and a plant action with the establishment bonus stated.
- **Irrigation strip:** soil moisture, water available, fertigation last applied, and a one-line "what this changes" for each action.
- **Pollination card:** hives placed, bloom activity, the pollination factor as a band, and a bloom-spray risk note when a spray is planned.
- **Contracted florist panel:** each contract with grade, quantity, delivery window, standing, documents, and the receivable once delivered.
- **Payback drawer:** capital spent, nightly energy to date, irrigation and pollination cost, revenue recognized, and a payback bar labeled "not yet demonstrated" until data supports it.
- **Empty state:** "No protected structure yet. Building one costs capital and posts to NAV; the climate runs at night."

## Feedback and consequences

- **Before commitment:** structure capital and NAV effect, nightly energy estimate, water and fert charges, the grade or yield factor expected to move, and contract delivery odds.
- **After commitment:** "Climate set to heat 18C, vents closed - 46 kWh posted"; "Fertigated 2.1 acres at 40 lb/ac - nitrogen factor up, $62"; "Hives sited - pollination factor now 1.12 for bloom"; "Delivered 40 bunches to Rosewood; $164 receivable in 14 days".
- **Warnings:** frost forecast with the structure off; humidity in the disease band; bloom spray within a hive radius; contract delivery in two days with grade below spec; cooler full.
- **Never hide:** the nightly energy cost of a climate regime, that a pollination factor is a band, or that a contract price is engine-settled.
- **In-dialog receipt:** setting climate, irrigating, siting hives and delivering a contract each end in place - kWh and dollars posted, the factor that moved, the bunch count and the receivable date - with "Do another".
- **Deal visible before commitment:** the climate dialog shows tonight's energy cost, cash after and the frost or humidity consequence before the regime is set; a contract shows grade, quantity, window, standing and expected receivable before signing.

## Progression and unlocks

- **New player:** one structure, one batch, one cut, one direct sale.
- **Mid game:** climate tuning, irrigation and fertigation, hive siting, and a first specialty contract.
- **Later:** multiple contracts with delivery windows, a premium grade, and a payback that finally clears.

## Failure and recovery

- "This batch expires tomorrow. Plant it or lose it." -> the plant action.
- "Humidity is in the disease band at closed vents. Open vents or risk grade." -> a one-tap regime change.
- "This spray cannot run while hives are active in bloom." -> the alternative product or the wait date.
- "Delivery is due in 1 day and the lot is grade B; the contract asks A." -> the grade gap and the options.
- "Energy bill of $210 posted overnight; cash is $80." -> the ledger and a cheaper regime.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Cutting and greenhouse work are work orders: the player sees the crew, hours, and what is skipped.
- Climate and irrigation can be scheduled; the desk shows what ran, what it cost, and a manual override.
- The apiary is an asset with hives that need management; the pollination card shows their state.

## Accessibility and comfort

- Full keyboard path: Flower desk -> Structure card -> climate dialog -> confirm; focus is trapped and restored.
- No color-only climate or risk: regime, humidity band, bloom, standing each carry an icon and a word.
- Units always: "18C", "62% humidity", "46 kWh", "$62", "1.12 factor", "40 bunches".
- The payback drawer has a text summary and a table toggle.
- Reduced motion stops the structure and count-up animation; numbers are final.
- 8th-grade copy; "fertigation", "pollination factor", "standing" and "payback" are explained on first use.
- At 360 px the Structure card, batch cards and contract rows stack with no horizontal overflow; the climate regime buttons, hive stepper and delivery action keep 44 px targets.
- Axe reports no serious or critical violations on the desk with the climate dialog open, and each control's name matches its visible label ("Set climate", "Plant batch").

## Player mental model and learnability

- **Prerequisites:** a structure changes temperature and humidity; plants need water, nutrients and pollinators; contracts promise a grade and a date.
- **Likely misconception:** that every paid input automatically raises the grade. The correction is the "what this changes" line and the payback drawer, which only credits an input when the engine's factor actually moved.
- **First success:** a batch planted into a structure that is then sold at a premium as the first bunches.
- **Teaching order:** the structure and its energy bill, then transplants, then irrigation, then hives at bloom, then premium cutting and cooling, then contracts.
- **Safe practice:** practice mode; climate changes are reversible; contracts are inspected before signing.

## Usability risks

- **Nightly energy is a surprise** - prevention: the climate dialog shows the cost per night and the running spend; recovery: a cheaper regime with its trade-off.
- **A pollination factor is trusted as a grade promise** - prevention: the factor is a band and the grade is shown after the cut; recovery: the grade distribution.
- **A contract delivery is missed silently** - prevention: delivery windows are on the card with a countdown and a readiness check; recovery: a shortfall action with standing consequences.
- **Payback is claimed too early** - prevention: the drawer says "not yet demonstrated" until settled revenue exceeds cost; recovery: the settled-versus-estimate markers.
- **A contract row disabled with no visible reason** - prevention: the row stays listed with its reason in text ("grade below spec", "window closed", "standing too low"); recovery: the reason links to the grade gap or the standing line.
- **A missing pollination factor read as 1.0** - prevention: no hives shows "no hives sited", never a neutral factor; recovery: the hive-siting action on the card.

## Emotional experience and pacing

- **Before:** ambition and a little nervousness about capital.
- **During:** the controlled pleasure of tuning a climate and seeing the crop answer; tension around delivery dates.
- **After:** pride at a fulfilled contract; a sober beat when a grade misses.
- **Peak and ending:** the peak is the first contract delivered at grade and paid; the ending is the payback drawer finally turning positive. Remove the feeling of spending blind: every dollar shows what it bought.

## Juice and feedback moments

- **Structure completed** (level 3): the structure footprint fills on the map and the climate panel unlocks; reduced motion: static footprint; sound: a low warm tone, opt-in.
- **Hives placed** (level 2): a small hive icon settles in the bloom zone and the pollination band moves; reduced motion: static icon; sound: a soft hum, opt-in.
- **Premium cut graded** (level 2): the grade bar settles into the premium band with the bunch count; reduced motion: final numbers; sound: a snip, opt-in.
- **Contract delivered** (level 3): the contract row closes with a seal and the receivable appears; reduced motion: static seal; sound: a confident chime, opt-in.

## Open questions

- Does a student understand a pollination factor as a multiplier on stem set, or is a simple "more bees, better grade" story enough?
- Should the climate panel show a nightly energy forecast before the first night, or only the bill after?
- Is a payback drawer motivating or discouraging in season one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The structure card shows covered acres and today's climate regime before any capital is committed.
- [ ] A transplant batch shows its cells, capacity and expiry, and is consumed once on planting.
- [ ] A climate regime shows its nightly energy cost before it is set, and the cost posts to the ledger.
- [ ] Irrigation and fertigation show a charge and the live factor they change, or an honest "no modeled effect".
- [ ] Hive siting shows the pollination factor and a bloom-spray risk before the spray.
- [ ] A cut mints a lot with provenance and the stand stays open for repeat cuts.
- [ ] A contract shows grade, quantity, delivery window, standing and documents before signing.
- [ ] The payback drawer separates settled revenue from estimates and never claims payback without evidence.
- [ ] Each stage (orientation, transplants, protection, irrigation, pollination, cutting, contracts) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or id appears on the Structure card, batch cards or contract panel; batches, fields, hives and contracts are picked from named lists.
- [ ] The climate dialog shows the nightly energy cost and cash after before the regime is set, and the receipt posts the kWh and dollars.
- [ ] A contract is disabled with its visible reason, and a missing factor or document is labelled rather than shown as neutral.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the payback honesty rule: the drawer never shows a positive payback while any revenue line is still an estimate.

## Core dependencies (out of scope)

- Heat-stress rules for bloom, pollination sensitivity, protected yield factors, energy pricing and contract settlement are engine models; the UI displays their results.
- Whether a flower pollination seam exists beyond generic crop pollination is engine/catalog truth; the UI shows the nearest owner and an honest gap note.
- Cooler capital, shelf life and NAV buckets for flower assets are catalog/engine truth.
- If the engine cannot publish a per-night energy estimate, the dialog shows "cost posts at night" instead of a guess.
