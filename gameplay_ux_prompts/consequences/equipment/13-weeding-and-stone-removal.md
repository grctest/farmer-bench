# Weeding and stone removal - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/13-weeding-and-stone-removal.md`. Focus: the Guided Farm experience of three tractor-mounted implements - the stone picker, the mechanical weeder and the row hoe - and the field that remembers what you skipped.

## Player fantasy

You are walking a field with an eye on the ground: stones that will bruise next year's crop, weeds that set seed and come back for seasons, a pass that should have waited for dry soil. You want to feel the quiet, cumulative competence of timely, well-set passes - and the honest frustration of a seedbank you built yourself, a stone load that broke the harvester, a compacted strip from working wet ground.

## Goals

- **See the baseline**: `stone_picker`, `mechanical_weeder` and `row_hoe` condition, hours, service, depth calibration, compatible tractor, field stone load, weed seedbank and stage, soil compaction and moisture, crop stage.
- **Name the limit**: all three need a 75 hp tractor; 2.4 m at 3 ac/h for the stone picker, 6.1 m for the weeder and the row hoe; T1 mount and the acquisition cost of each.
- **Feel the first effect**: a skipped pass raises the weed stage, a wet pass adds compaction, a stone load rises on the field card, a tine breaks.
- **Watch it compound**: weed seed return, stone bruise dockage, compaction, wear, breakdown hazard and missed-window debt.
- **See the spread**: stones into the harvester, weeds into adjacent fields, compaction into the next crop, a broken implement consuming the shared tractor and crew.
- **Find it after the year boundary**: stone load, seedbank, resistance, compaction, wear and debt.
- **Act on the first warning**: weed stage rising, stone load high, wet or frozen soil, calibration overdue, tine strike - cause, ids, deadline, action.
- **Recover at a real cost**: calibrate, re-pass, treatment charge, repair with parts, hire, or replace.
- **Face the buyer**: downgraded crop is discounted at every outlet; the implement sells for less if damaged.
- **Reconcile**: treatments, repairs, crop sales and NAV once.

## Where it appears

- **Guided Farm:** the Equipment desk implement tiles, the field-care planner (stone pick, weed, row hoe), the field ground card (stone load, seedbank, compaction, moisture), the crop stage strip, the repair shop and the weed alert card.
- **Manual:** the field-work and machinery tool groups - implement picker, field picker, depth and timing form.
- **AI cockpit:** the job view with the pass call, seedbank and stone deltas, and any refused pass with its code.

## Core loop

1. **Notice** the field card: weed stage, stone load, soil moisture, crop stage, implement readiness.
2. **Choose** the pass - stone pick, weed, row hoe - or to calibrate first.
3. **Confirm** with acres, expected stone removal, expected weed control, compaction risk, fuel and hours.
4. **See** the field update, the implement wear, the journal line and the weed alert if the stage rose.
5. **Plan the next pass**: wait for the right stage, avoid wet ground, or repair a broken tine.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Calibrate | Care wizard | Implement, depth kind | Advances the ordinal; improves control |
| Stone pick | Field-care planner | Field, stone picker | Removes stone load; wear on basket and shanks |
| Weed | Field-care planner | Field, weeder | Lowers weed stage and seed return |
| Row hoe | Field-care planner | Field, row hoe | Inter-row control, with crop-injury risk |
| Treat weeds | Weed card | Field, species | Posts a treatment charge |
| Repair | Repair shop | Implement, parts | Posts downtime and cost |
| Sell implement | Auction house | Implement | Quote from condition |

- **Control specificity:** the field and implement are pickers (the field shows weed stage, stone load and moisture, the implement its condition, calibration and tractor pairing), and the pass is a select of what the attached implement can do.
- **Bounds, units and defaults:** depth is a bounded number in cm defaulted to the calibrated setting; acres defaults to the full field; the tractor picker refuses an underpowered pairing in text rather than hiding it; every figure shows seeds/m², kg/ha, % or acres.

## Screens and panels

- **Implement tiles:** condition, hours, service, depth calibration chip, tractor pairing.
- **Field ground card:** stone load with a band, weed seedbank and stage, compaction, moisture, and the crops sensitive to stones.
- **Pass planner:** stage, moisture, expected control, compaction risk, fuel, and a go/wait verdict.
- **Weed alert card:** species, stage, seed-return projection, and the tools that would control it.
- **Repair shop:** quote, downtime and the field passes it blocks.
- **Empty state:** "No field-care implements yet. Buy a mechanical weeder and a 75 hp tractor from the Shop."

## Feedback and consequences

- **Before commitment:** acres, expected stone removed, expected weed control, compaction risk, fuel - estimates labelled.
- **After commitment:** settled seedbank, stone load, compaction, implement wear, journal.
- **Warnings:** wrong stage, wet or frozen ground, stone load high, calibration overdue, tine strike, tractor missing.
- **Never hide:** that weed seed return is multi-season, that a wet pass compacted the soil, or that a stone load will reach harvest.
- **Deal before commitment:** the pass dialog shows acres, expected stone removed, expected weed control, compaction risk, fuel, the round cost and cash before → after in one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the pass, calibration and treatment dialogs keep a receipt - settled seedbank, stone load, compaction, implement wear and the cost lines - with "Do another" until dismissed.

## Progression and unlocks

- **New player:** mechanical weeder on one field; learn stage, depth and dry conditions.
- **Mid game:** stone picker, row hoe, calibration, crop injury from mistiming.
- **Later:** multi-season seedbank management, resistance, compaction recovery, contractor hire.

## Failure and recovery

- "The weeds have set seed. The seedbank will carry into next season." -> Pass earlier; the seedbank stays on the record.
- "The ground is saturated. This pass will compact the field." -> Wait, or accept the labelled cost.
- "A stone jammed the harvester. Bruise dockage applied to this lot." -> Pick stones before harvest.
- "The stone picker's shank broke. Parts arrive tomorrow; the planting window is 2 days."
- "The row hoe was run at the wrong crop stage. Crop injury is visible." -> The field card shows it; next time wait.
- Every refusal keeps the field and implement selected and names the next valid action.

## Workers and automation

- The crew panel shows the operator, skill and shift; fatigue before a precision pass is a visible risk.
- A custom weed control or stone-picking contractor is a dated booking with a rate, shown beside the owned implement.
- The plan queue can stage: stone pick -> weed -> row hoe -> scout.

## Accessibility and comfort

- Keyboard path: field card -> planner -> pass -> confirm.
- Seedbank, stone, compaction and stage are icon plus text with numbers.
- Seeds/m², kg stones/ha, % compaction, acres and $ with tabular figures.
- Reduced motion: field strips settle instantly; no shaking on a strike.
- Seedbank, stone bruise, inter-row, resistance and compaction have plain-language tooltips.
- The field ground card and pass planner fit 360 px with no horizontal overflow; depth steppers and Confirm are 44 px targets; axe reports no serious or critical violations in the pass dialog.
- Stage, stone load and compaction are icon plus words with numbers ("stage 3 - seeding", "stones high - 2.1 t/ha"), so the band shading is never the only signal.

## Player mental model and learnability

- **Prerequisites:** weeds multiply if they seed; stones damage machines and crops; wet soil compacts; a pass must be timed to the crop.
- **Likely misconception:** "one pass solves weeds." The field card must show the seedbank as a bank that pays out over years, so one pass is visibly a deposit, not a cure.
- **First success:** a timely weed pass that visibly lowers the stage and the seed return.
- **Teaching order:** stage and timing -> depth and calibration -> stones -> compaction -> seedbank over seasons -> resistance.
- **Safe practice:** practice mode; passes are previewed; treatment and repair are quoted.

## Usability risks

- **A pass is run at the wrong stage** - prevention: the planner shows stage and a go/wait verdict; recovery: crop injury is shown on the field card.
- **The seedbank is mistaken for the visible weeds** - prevention: the card separates current weeds from the seedbank and the projected return; recovery: the multi-season projection shows when it pays down.
- **A wet pass is completed as if dry** - prevention: moisture and compaction risk are shown before commit; recovery: the compaction stays on the field and the next dry pass is offered.
- **Stone damage surprises at harvest** - prevention: the stone load band appears on the field from day one; recovery: the harvester dockage names it.
- **The pass is blocked by a missing tractor and the reason is only a greyed row** - prevention: the planner writes the reason in text ("no 75 hp tractor free - 2 busy") beside the tractor list; recovery: the field and implement stay selected so the pass runs as soon as one frees.
- **The expected weed control is read as a settled result** - prevention: the control and stone figures are labelled estimates until the pass settles; recovery: the receipt shows the settled seedbank and load with the difference explained.

## Emotional experience and pacing

- **Before:** a practical, grounded mood - a field, a tool, a decision.
- **During:** the steady rhythm of a good pass; a wince at a strike or a wrong stage.
- **After:** quiet satisfaction at a cleaner field, or a lesson learned from a seeded weed.
- **Peak and ending:** the peak is a clean, timely pass on dry ground; the ending is next season's seedbank. Remove tedium: the pass should be one clear decision, not a spreadsheet.

## Juice and feedback moments

- **Weed pass completes** (level 2): the weed stage chip drops and the field strip clears to the settled seed return; reduced motion: final strip; sound: a soft tine rustle, opt-in.
- **Stone load cleared** (level 2): the stone band falls and the harvest risk chip dims; reduced motion: final band; sound: a clatter into the hopper, opt-in.
- **Crop injury** (level 2): the field card holds an amber injury note with the stage that caused it; reduced motion: static note; sound: none.

## Open questions

- Should seedbank be a number, a band, or a species list?
- How many seasons should the player see before weed pressure feels real?
- Is row-hoe crop injury too punishing for a first pass, or the right lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows stone load and seedbank before the first pass.
- [ ] Wrong-stage and wet-ground passes show their consequences before commit.
- [ ] Seed return from a seeded weed persists into the next season.
- [ ] A stone load is traceable to harvest bruise dockage.
- [ ] Implement wear, repair and crop sales reconcile once in the ledger.
- [ ] No raw implement id, tool name or JSON appears on a player surface; the implement and pass are named in words.
- [ ] Depth and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The pass dialog shows the deal (expected control, stone removed, compaction risk, fuel, cash before → after) before Confirm and ends in a receipt with "Do another".
- [ ] The pass dialog is 360 px overflow-free and axe serious/critical clean, and stage and stone load read without the band shading.

## Core dependencies (out of scope)

- Seedbank advance, weed stage, stone damage, bruise dockage, compaction and crop injury are engine models; the UI displays them.
- Calibration stamps, implement condition and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
