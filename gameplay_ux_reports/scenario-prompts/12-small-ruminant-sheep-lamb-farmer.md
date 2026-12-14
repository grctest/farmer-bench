# Sheep / small-ruminant farmer (wool and lamb) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sheep are a real species with wool, FEC, pasture, predation and guardian-dog engine support, and the Animals desk has a Herd page with condition, feed and water reserves, reproduction, sale blocks and withdrawal clocks plus guided care, but there is no Flock screen with Wool, Pasture and Predation tabs, no FEC or resistance display, no annual shearing gate, and no guardian-dog assignment card.

## What the prompt asks for

- Read the flock: days to shearing, hoof and drench due dates, body condition, pasture cover, predator risk, care reasons and the next enabling action.
- Acquire and pasture: buy ewes, a ram or a guardian dog with species, age, weight, fence and pasture capacity visible before the trailer arrives.
- Run the chores: register species detail, do hoof and parasite checks, walk the dogs, and keep feed, water and copper-safe minerals right.
- Do the procedures: tag, castrate, trim hooves, dental checks and dehorn with operator skill, cost and complication risk visible.
- Health and shearing: FEC-test, drench on evidence, vaccinate, treat with withdrawal, and shear once a year without double-clipping the wool lot.
- Manage predation and pasture: install controls, dispose of dead stock, rotate paddocks within rest and residual limits, and keep stocking density honest.
- Sell wool and lamb lots through the right outlets, then read a season recap of fleece, lamb crop and cost.
- A Sheep card and a Flock screen with Home, Feed, Health, Wool, Pasture, Predation, Sell and History tabs, plus suggestions, journal lines and a chore list.
- Warnings for worm burden, resistance, heat stress, overdue shearing, pasture below residual, predator sightings and lameness.
- A full keyboard path, non-colour status, units everywhere, chart summaries with table toggles, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sheep card and Flock screen with eight tabs | no | no | no | `farm-board.tsx:56-57` maps sheep/lamb to a `SHP` glyph in a generic herd tile; `animals-desk.tsx:517-548` has one Herd page with Home, Feed, Health, Breeding, Sell, History |
| Flock header: ewes, lambs, ram, condition, wool length, pasture days, predator risk, withdrawal, shearing chip | partial | partial | no | `animals-desk.tsx:903-913` chips count herds/head/species/capacity/care; `herd-plan.ts:128-235` sections and `486-522` condition gauge; no wool length, pasture days, predator risk or shearing chip |
| Buy ewes, a ram or a guardian dog with capacity preview | partial | partial | partial | Generic `buy-livestock` (`action-catalog.ts:208-214`); housing gauges (`animals-desk.tsx:999-1034`); species and head come from `HerdChoice` (`entity-choices.ts:83-95`) but no age, weight, fence or pasture capacity |
| Register species detail and run chores | partial | partial | no | `register_species_detail`, `perform_species_chore`, `get_species_status` (`species-husbandry.ts:25-113`); sheep aliases `famacha_score` and `scrapie_tag` in `manage_livestock` (`livestock.ts:97`); none are Guided chores |
| Procedures: tag, castrate, trim, dental, dehorn with skill and complication | partial | partial | no | `animal_care` task list includes `foot_trim` and `shear` (`animal-care.ts:351`); no procedure card with operator skill or complication risk |
| FEC test, drench on evidence, resistance meter, vaccine, withdrawal | partial | partial | partial | `treat` and `husbandry-deworm` actions (`action-catalog.ts:235-243`, `364-373`); withdrawal clocks and sale block (`herd-plan.ts:281-329`, `625-652`); no FEC or resistance view, and `FEC_VALID_DAYS` is engine-only (`livestock-husbandry.ts:829-830`) |
| Shear once a year and create one wool lot | partial | partial | no | `husbandry-shear` action (`action-catalog.ts:374-383`); `animal-care.ts:634-640` applies the clip; the annual gate is engine-side (`livestock-husbandry.ts:2037-2085`); no Wool tab, gate, grade or lot card |
| Predation controls, guardian dog, dead-stock disposal | partial | partial | no | `manage_predation` is a specialist tool (`predation.ts:27-60`); wildlife control rows appear in `pest-desk.tsx:629-650`; no guardian assignment card, and `predationRiskBand` is observed (`observe.ts:1289`) but unused |
| Pasture map with cover, rest, residual and stocking density | partial | no | no | `pasture` action wraps `manage_pasture` (`action-catalog.ts:199-206`); `rotate_pasture`, `graze_paddock`, `assign_pasture` are specialist tools (`housing.ts:1132`, `1298`, `1323`); no paddock panel |
| Sell wool, lamb and cull tickets with grade, micron, fees and gate | partial | partial | partial | `sell-livestock`, `auction-livestock`, `cull` (`action-catalog.ts:283-292`, `797-812`); `cullQuote` shows linked sale records (`herd-plan.ts:565-570`); no wool-specific ticket |
| Warnings and care reasons | partial | partial | no | Care badge and hints (`animals-desk.tsx:758-808`), herd alerts (`herd-plan.ts:573-600`), withdrawal banner (`animals-desk.tsx:299-313`) |
| Chores, shearing shed session and plan queue | partial | partial | no | `workforce-panel.tsx` lists crew; `plan-tray.tsx` stages actions; no shearing session with crew size or duration |
| Tutorial for the sheep loop | no | no | no | `tutorial.ts:70-107` has only generic plant/tend/harvest/sell objectives |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- `animals-desk.tsx` is species-agnostic. There is no Wool tab, no annual clip gate, no micron or grade card, no fleece history and no heat-relief chip.
- `entity-choices.ts:83-95` keeps only id, species, head, health, feed, water, housing, withdrawal, heat/cold danger and flags. `HerdObservation` already carries `welfare`, `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `flyRiskBand`, `nutrition.conditionScore`, `mineral.copperBand`, `standstill` and `genetics` (`observe.ts:1289-1350`), none of which reach the flock card.
- No FEC evidence, no egg count and no resistance history is shown; `husbandry-deworm` is a blind generic form, so the lesson "drench on evidence" cannot be taught.
- No annual shearing gate: a second shear is refused by the engine (`livestock-husbandry.ts:2056`) but the button gives no reason, next date or wool-lot outcome.
- No guardian-dog card or assignment view, although `manage_predation action=assign_guardian` exists (`predation.ts:50-60`) and `guardian_dog` is a purchasable species.
- No pasture rotation panel; rest days, residual height and stocking density are not rendered anywhere in the dashboard.
- No copper-mineral warning surface, although `assess_copper_risk` is a registered read tool (`w3-read-tools.ts:544`) and `mineral.copperBand` is observed.
- `action-catalog.ts` has no `predation`, `guardian`, `FEC`, `weigh` or `pasture-rotate` verbs; those stay in the tool index.
- `suggestions.ts:97-341` has no shearing, drench or predator nudge, and the tutorial has no sheep step.

## Proposed UX

- **Sheep card (farmstead map):** the herd tile keeps the `SHP` glyph and adds condition band, wool-length chip, pasture days and a predator flag. Selecting it opens the Flock screen.
- **Flock screen:** a header with ewes, lambs, ram, average condition, wool length, pasture days, predator risk, withdrawal and shearing chips. Tabs: Home, Feed, Health, Wool, Pasture, Predation, Sell, History.
- **Home:** mob cards with class, head and condition; housing and pasture capacity bars; a species-detail badge with a one-click "Set up flock" action when detail is missing.
- **Feed:** ration and reserve meters with a copper-safe mineral flag that names the safe alternative before feeding.
- **Health:** FEC result with its date and validity, drench history, resistance meter, vaccine record, withdrawal countdown and a drench dialog that shows egg count, resistance cost and withdrawal.
- **Wool:** fleece length, shearing date, the annual clip gate with the last clip date, the wool lot with grade and weight, and a heat-relief chip that says active or not measured.
- **Pasture:** paddock list with cover, rest days, residual height and stocking density, a graze action and a rotation warning that explains the rest shortfall.
- **Predation:** risk band with contributing factors, installed controls, a guardian-dog card naming its assigned mob with a one-click move, and a dead-stock disposal card.
- **Sell:** wool, lamb and cull tickets with grade, micron or weight, fees and gate.
- **Primary flow:** notice the shearing chip -> open Wool -> shear -> read the lot grade and weight -> sell -> the ticket and journal line settle -> the season recap shows fleece, lamb crop and cost.

## Data and server needs

- Project `speciesDetail`, `welfare`, `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `flyRiskBand`, `nutrition`, `mineral`, `standstill` and `genetics` from `HerdObservation` into the herd/flock view instead of dropping them in `entity-choices.ts` and `herd-plan.ts`.
- Expose the annual wool clip state (last shear year, gate open/closed, lot id, grade, kg) and the FEC record (egg count, test day, resistance accumulator) from the husbandry engine.
- Project pasture paddock state (cover, rest days, residual height, AU/ha) into the field or flock view.
- Project guardian assignment (dog herd id, assigned mob) and predation controls with permits and decay.
- Surface the copper-risk readout in the feed and mineral forms.
- Map `perform_species_chore`, `manage_predation` and the pasture rotation tools into `action-catalog.ts` with sheep-safe defaults.

## Accessibility

- Keyboard path: map -> Sheep card -> tabs -> dialog -> confirm; the action dialog traps focus (`action-dialog.tsx:64`).
- No colour-only status: withdrawal, heat, worm burden and predator risk each carry an icon and a word.
- Units everywhere: "96 ewes", "384 kg wool", "micron", "FEC 640 epg", "cm pasture", "days rest".
- The pasture cover chart and FEC history have text summaries and table toggles.
- Reduced motion removes shearing and count-up animations; the numbers are final.
- 8th-grade copy; FEC, resistance, micron, residual, AU/ha and guardian dog are explained on first use.

## Player mental model and learnability

- **Prerequisites:** sheep eat pasture; wool grows and is cut once a year; worms and feet need care; a dog can guard; pasture needs rest.
- **Likely misconception:** a drench always works and shearing can be repeated for more wool. Health must show resistance rising with each drench, and Wool must show the annual clip gate.
- **First success:** shearing the first mob and selling the first wool lot.
- **Teaching order:** buy -> pasture -> chores -> trim -> FEC and drench -> shear -> lambing -> predation and rotation.
- **Safe practice:** practice mode with a small flock; a drench can be previewed; a sale can be cancelled; a pasture move is reversible.

## Usability risks

- **Drenching without a FEC is read as harmless** - prevention: the drench dialog shows the egg count, resistance cost and withdrawal; recovery: Health shows resistance over time.
- **A second shear is expected to pay** - prevention: Wool shows the annual gate and the last clip; recovery: the button is disabled with the reason and the next date.
- **Heat relief is assumed after shearing** - prevention: the wool card says whether relief is active or not measured; recovery: flock condition and the journal line state the actual effect.
- **Trust risk - the wool lot weight looks settled before sale** - prevention: the lot card marks weight as measured but price as an estimate; recovery: the sale ticket shows the settled grade and net.
- **A guardian dog is assumed to guard the wrong mob** - prevention: the dog card names its assigned herd; recovery: a one-click move with a preview.

## Emotional experience and pacing

- **Before:** quiet affection for a flock and a dog, and satisfaction at a clean paddock.
- **During:** a steady chore rhythm with small spikes - a worm count, a predator sighting, a lambing.
- **After:** pride in a fleece and a lamb crop; a pang when a ewe is culled.
- **Peak and ending:** the first shearing and wool sale is the peak; the season recap is the ending - fleece, lamb crop and cost. Remove tedium: a chore that teaches nothing should be assignable.

## Juice and feedback moments

- **Shearing** (level 3): the fleece peels and the wool lot card settles on kg and grade; reduced motion: final numbers; sound: a soft shear buzz, opt-in.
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

## Core dependencies (out of scope)

- Species lifecycle baselines, wool yield, FEC and resistance, pasture growth and predation are engine models; the UI displays their outputs.
- Wool, lamb and cull prices and processor rules are catalog/engine truth.
- Chore intervals, procedure skill and the annual shearing gate are engine rules; the UI surfaces the state and the reason.
- If the engine cannot confirm heat relief after shearing, the card says "not measured" rather than claiming relief.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `animals-desk.tsx` is species-agnostic. There is no Wool tab, no annual clip gate, no micron or grade card, no fleece history and no heat-relief chip.
  - `entity-choices.ts:83-95` keeps only id, species, head, health, feed, water, housing, withdrawal, heat/cold danger and flags. `HerdObservation` already carries `welfare`, `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `flyRiskBand`, `nutrition.conditionScore`, `mineral.copperBand`, `standstill` and `genetics` (`observe.ts:1289-1350`), none of which reach the flock card.
  - No FEC evidence, no egg count and no resistance history is shown; `husbandry-deworm` is a blind generic form, so the lesson "drench on evidence" cannot be taught.
  - No annual shearing gate: a second shear is refused by the engine (`livestock-husbandry.ts:2056`) but the button gives no reason, next date or wool-lot outcome.
  - No guardian-dog card or assignment view, although `manage_predation action=assign_guardian` exists (`predation.ts:50-60`) and `guardian_dog` is a purchasable species.
  - No pasture rotation panel; rest days, residual height and stocking density are not rendered anywhere in the dashboard.
  - No copper-mineral warning surface, although `assess_copper_risk` is a registered read tool (`w3-read-tools.ts:544`) and `mineral.copperBand` is observed.
  - `action-catalog.ts` has no `predation`, `guardian`, `FEC`, `weigh` or `pasture-rotate` verbs; those stay in the tool index.
  - `suggestions.ts:97-341` has no shearing, drench or predator nudge, and the tutorial has no sheep step.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
