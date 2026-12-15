# 8-row planter - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-14-planter-8row.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The seedbed is ready, the window is short, and your 8-row planter is hitched and humming. You set the population, watch the acres roll, and a week later the field comes up even. You feel the difference between a machine that is calibrated and one that only looks ready.

## Goals

- Make planting a timed, satisfying job: field, crop, population, depth, options, tractor, seed - all visible before the pass.
- Make calibration meaningful: an overdue planter visibly produces a worse stand, and calibrating is a cheap, quick fix.
- Teach that capacity is a window: 5 ac/h against the optimum planting window, not just a number.
- Make tractor compatibility and no-till/trafficability gates plain before the player commits.
- Keep the planter's wear, service, breakdown, repair and lay-up in the same asset page.
- Every planted acre traceable to a stand the player can inspect.

## Where it appears

- **Guided Farm:** a "Plant" card on a field when the window opens, with crop recommendation and a readiness checklist (tractor, seed, calibration, trafficability); a Planting Wizard; a "Stand check" card after emergence.
- **Manual:** the planter in the machinery roster; a `plant` work-order form with field, crop, seed, population, depth, options and tractor; calibration form; factory-options panel; repair and lay-up forms.
- **AI cockpit:** a planting job view showing the model's field choice, settings, seed use, acres completed, calibration state, and the resulting stand versus request.

## Core loop

1. **Notice** - the field card says "Planting window open - 6 days left" and the planter chip shows "Ready / Calibration overdue".
2. **Choose** - open the wizard, pick the field and crop, and read the recommended population and depth.
3. **Adjust** - set population and depth, attach the tractor, choose factory options, and check seed on hand.
4. **Confirm** - the preview shows acres, seed, hours, diesel, labour, expected stand, and warnings (underpowered tractor, wet field, overdue calibration).
5. **See** - after the pass, the field map shows planted acres, the stand forecast updates, and a stand-check card follows emergence.
6. **Continue** - calibrate, refill seed, or plant the next field before the window closes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy / lease planter | Shop > Machinery | New, used or lease | Cash or lease posts; 0-day lead for 8-row |
| Attach | Planter card > Attach | Tractor | Attachment bound; 0.5 h charged |
| Plant | Field card, plan queue | Field, crop, seed, population, depth, options, operator | Work order runs; seed and hours debited; stand created |
| Calibrate | Planter card > Maintenance | Calibration | 1 h labour; calibration stamp reset; population error cleared |
| Add factory option | Planter detail > Options | No-till coulter, precision seed meter | Cost and weight added; option persisted |
| Service / repair | Planter card | Standard, express, yard | Quote, downtime, condition restored |
| Winter lay-up | Planter card > Winter | Confirm | Fee posts; implement unavailable until reactivated |
| Sell / auction | Holdings > Planter | Private or auction | Proceeds or receivable |

- Control specificity: population (seeds/ac, thousands separators) and depth (in, 0.25 steps) are bounded steppers defaulted to the crop recommendation; field and tractor are searchable selects, seed a named picker with on-hand shown, and the preview updates live.

## Screens and panels

- **Planting Wizard:** field picker (with window and trafficability badges), crop and seed picker, population and depth steppers with recommended ranges, factory-option toggles with weight and price, tractor picker with hp match, seed-on-hand chip, and a right-hand preview.
- **Readiness checklist:** Tractor 75 hp+, seed available, calibration current, field trafficable, planter not grounded. Each row is a green check or an amber action link.
- **Stand check card:** emerged plants vs target population, gap pattern, a small field map heat overlay, and a "what caused it" note (calibration, depth, crusting, compaction).
- **Planter asset page:** condition ring, hours, service due, calibration date, attached tractor, factory options.
- **Shop compare card:** new / used / lease, 0-day lead, 75 hp requirement, 6.1 m width and 5 ac/h capacity.
- **Records:** planting log by field with population, depth, seed, options and outcome.

## Feedback and consequences

- **Before commitment:** acres, seed units, operator hours, diesel, cost, expected stand, and warnings. An overdue calibration warning says "Population error likely - calibrate for 1 h to fix".
- **After commitment:** planted acres appear on the map, the seed bin drops, the ledger posts, and the stand forecast becomes a real number.
- **Calibration matters:** an overdue planter produces a visibly worse stand with uneven emergence; the stand check names the cause and links to calibration.
- **Compaction:** the options' weight shows a compaction note for the field; a heavier setup is a trade-off, not a free upgrade.
- **Trafficability:** a wet or frozen field is refused with a reason and the next window estimate.
- **Deal before commitment:** the wizard's right-hand preview shows acres, seed units, hours, diesel, cost and expected stand, with the stand labelled a forecast and the calibration penalty as its own line when overdue.
- **Receipt in the dialog:** the pass ends on a planted receipt - acres, seed used, hours, cost, stand forecast - with a "Plant another field" action; the stand check later links back to this receipt.

## Progression and unlocks

- Unlocks when the player first owns a field and reaches the planting phase; the first pass is guided with fixed crop and population.
- Later unlocks: depth and population tuning, factory options, calibration management, tractor matching, stand diagnosis.
- Knowledge cards: "The planting window", "Population vs stand", "Why calibration is the cheapest yield".

## Failure and recovery

- **Underpowered tractor:** "This tractor has 60 hp; the planter needs 75" with a tractor picker action.
- **Untrafficable or frozen field:** refusal with the reason and a "check another field" action.
- **Empty seed:** the order queues with "Buy seed" as the next step; no stand is minted.
- **Overdue calibration:** a warning, not a block - but the preview honestly shows the expected stand penalty.
- **Grounded or broken planter:** out-of-service card, ETA, repair CTA.
- **Failed cold start:** retry or wait.
- **Rejected repair or failed auction:** no state change; next step shown.
- **Retry:** no double seed use, no double-planted acres, no double charge.

## Workers and automation

- Planting is a crew duty with a tractor-operator requirement; the crew panel shows assignment, hours and skill match.
- A planting plan can be queued across fields ("plant the north block in order") and executed by crew; the queue shows each field's window and status.
- The AI cockpit shows each pass as a step with settings, preview, result and stand outcome, so a model's planting decisions can be compared across runs.

## Accessibility and comfort

- Keyboard: field and tractor pickers are searchable selects; steppers take arrows; the primary Plant button is last in tab order after the preview.
- Window and trafficability badges use icon + text, not color alone.
- Reduced motion disables the field-map sweep and number tweening.
- Units always shown (ac, seeds/ac, in, hp, m, ac/h); population numbers use thousands separators.
- The stand map has a table alternative with per-zone values.
- Keyboard: pickers are searchable selects, steppers take arrows and typed entry, Tab runs field, crop/seed, population, depth, options, tractor, preview, Plant; Escape closes the wizard with a discard guard when settings changed and returns focus to the Plant card.
- At 360 px the wizard stacks form and preview into one column with no horizontal overflow; 44 px targets on steppers and Plant; axe clean for serious/critical violations with the wizard open; checklist badges read the same words as their visible text.

## Player mental model and learnability

- **Prerequisites:** the student has a field in the planting phase and knows seed goes in at a depth and population.
- **Likely misconception:** if the planter runs, it plants well. An overdue calibration produces uneven emergence, and a wet or frozen field should not be planted at all, so the readiness checklist must be visible before the wizard.
- **First success:** plant a small field inside the window with the guided fixed crop and population, then read the stand check after emergence.
- **Teaching order:** the window, tractor and seed readiness, population and depth, calibration, factory options, then stand diagnosis.
- **Safe practice:** a rejected pass does not double-plant or double-charge, and the stand check explains what a bad pass cost.

## Usability risks

- **Planting with an underpowered tractor** - prevention: the readiness row compares hp ("This tractor has 60 hp; the planter needs 75"); recovery: the tractor picker is in the refusal.
- **Skipping calibration** - prevention: the warning names the population error and the one-hour fix; recovery: the stand check links the cause to Calibrate.
- **Reading a heavier option set as a free upgrade** - prevention: each factory option shows price, weight and a compaction note; recovery: the preview compares expected stand with and without.
- **Trusting the stand forecast as the final stand** - prevention: it is labeled a forecast until the stand check; recovery: the stand check shows emerged versus target with a cause note.
- **A zero or blank seed-on-hand chip read as plenty** - prevention: unknown stock says "stock unknown" and a zero says "0 seeds - buy", never a quiet blank; recovery: "Buy seed" is the queued next step.
- **A readiness row that is amber with no action** - prevention: every amber row is an action link that names its fix ("Attach a 75 hp+ tractor"); recovery: the link opens the matching picker in place.
- **Reading the window badge as a guarantee** - prevention: the badge shows days left and a stale-window state when the date moved; recovery: the preview re-checks trafficability at confirm.

## Emotional experience and pacing

- **Before:** urgency - the planting window is short.
- **During:** focused setup, with a rhythm as acres roll.
- **After:** hope at emergence, then an honest stand check.
- **Peak and ending:** the even-emergence stand check is the peak; the field map is the ending. Remove the frustration of an unexplained thin stand.

## Juice and feedback moments

- **Planting pass runs** (level 2): the field map fills row by row and the seed bin drains; reduced motion: map fills instantly; sound: planter clatter, opt-in.
- **Readiness checklist greens up** (level 1): each row flips from amber link to green check; reduced motion: instant flip; sound: none.
- **Calibration overdue banner** (level 1): an amber banner with the estimated stand loss; reduced motion: static; sound: none.
- **Stand check card** (level 2): emerged versus target bars compare, with the cause note; reduced motion: final bars; sound: none.

## Open questions

- Does the 5 ac/h capacity make the window feel like a real constraint on a starter farm?
- Which cause - depth, calibration, crusting, compaction - do students misdiagnose most, and can the stand check fix that?
- Is a no-till coulter worth its weight for a first-season student, or is it a trap?

## Acceptance criteria

- [ ] A student can plant a field without reading JSON or a tool name.
- [ ] The readiness checklist covers tractor power, seed, calibration, trafficability and planter condition.
- [ ] An overdue calibration produces a visibly worse stand and a clear cause-and-fix link.
- [ ] The preview shows acres, seed, hours, diesel, cost and expected stand before confirming.
- [ ] Planting a no-till field or an underpowered tractor is refused with a plain reason.
- [ ] Factory options show their price, weight and field effect.
- [ ] Every planted acre is inspectable in the field map and records.
- [ ] Retrying a rejected pass does not double-plant or double-charge.
- [ ] No raw tool name, JSON or field/seed id appears in the wizard; fields, seeds and tractors are named pickers.
- [ ] Population and depth are bounded to their ranges, unit-labelled (seeds/ac, in) and defaulted to the crop recommendation.
- [ ] The preview shows acres, seed, hours, diesel, cost and expected stand (labelled a forecast) before Plant.
- [ ] Unknown seed stock reads "stock unknown", never as plenty, and every amber readiness row is an action link.
- [ ] The pass ends in a planted receipt with a plant-another action.
- [ ] At 360 px the wizard has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The exact emergence, population-error and compaction math, seed prices and crop yield response are engine-owned; the UI displays their outcomes.
- Field capacity and working width come from the catalog; if they are absent from a projection, the UI must not invent them.
- Calibration kinds and intervals are engine-owned; if a planter calibration is not live, do not show a calibration control.
- Repair quotes, downtime, auction fees and depreciation are engine economics.
