# Herbicide carryover - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-02-herbicide-carryover.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a `Carryover` field-card chip, a carryover column in the Weed screen and a real plant-back refusal at planting exist, but residue is a bare number with no band or countdown, there is no Soil card or crop table, the refusal is not previewed with an earliest safe date, and the spray that caused it has no history list.

## What the prompt asks for

- Herbicide residue as a field meter that decays over time, faster with more organic matter.
- The plant-back restriction made concrete: which crops are allowed, how many days remain, and why.
- A risky planting refused with a specific reason and a useful alternative, changing nothing.
- The causing spray traceable: product, date, field and cost in one history list.
- Patience and rotation taught as tools, not punishment.
- A `Residue` chip, a Soil detail card, a planting warning, journal and inbox entries.
- A crop table with `safe today` / `safe in N days` / `not recommended` and a short reason.
- Every wait shown with an end date; a missing reading never drawn as clear.
- Accessibility: keyboard path, bands as words plus icons, a real table, units, reduced motion.
- An AI cockpit `Planting decision` view with the residue, the required wait and the model's choice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Residue chip on the field card | partial | partial | no | `Carryover` chip `x residue` from `herbicideCarryover` (`crop-plan.ts:312-320`); it has no band word, no days and no meter, and is a non-interactive span (`crop-desk.tsx:190-230`) |
| Residue card with band, organic matter, days remaining and last spray | no | no | no | No Soil card exists; organic matter % appears only in spatial telemetry (`grid-telemetry.tsx:226-246`). The Weed screen has a Carryover column (`pest-desk.tsx:1202-1205`, `1269-1273`) with the raw value only |
| Crop table: safe today / safe in N days / not recommended, with reasons | no | no | no | Nothing lists crops against residue; the planting form's field picker carries no carryover (`entity-choices.ts:38-81`) |
| Planting dialog with a green/red plant-back row | partial | partial | no | The crop season wizard previews the label plant-back (`crop-season-wizard.tsx:44-55`; `pest-plan.ts:1452-1489`) from `labelGateInputs` (`observe.ts:422-455`), which is the last spray's label interval, not the carryover gate |
| Risky planting refused with required days and an alternative | partial | partial | no | `plant_field` refuses with `PLANT_BACK_RESIDUE`, `requiredDays`, `elapsedDays`, `carryover` and `enablingTool: advance_one_day` (`field-work.ts:315-360`); the generic preview banner shows the code and sentence (`action-dialog.tsx:475-503`; `outcome-banner.tsx:466-560`) but no safe date or crop alternative |
| Earliest safe date always shown with the wait | no | no | no | `plantBackWindow` computes a `safeDay` from a published basis but is unused (`pest-plan.ts:768-820`); the carryover gate publishes no end date |
| Spray history: product, date, field, cost | partial | partial | no | Work-order records exist in `context.records` but the Records dialog is an id browser with search (`records-dialog.tsx:24-45`); the sprayer card shows tank residue, stock and notices, not past applications (`sprayer-hygiene-card.tsx:70-130`) |
| Decay visible over days and chip clearing | partial | partial | no | The chip value updates with the observation each turn (`crop-plan.ts:312-320`); no countdown, trend or band step. Decay is nightly (`agronomy.ts:1501-1504`; `soil.ts:1334-1353`) |
| Organic matter effect explained | no | no | no | Decay uses `organicMatterPct` (`soil.ts:1334-1353`) but no surface mentions it |
| Empty state | partial | partial | no | The Weed screen's "No weed pressure or carryover reported" (`pest-desk.tsx:1177-1181`); no field-level "no residue" card |
| Refusal in journal and no state change | partial | partial | no | Refusing tools return the same state (`field-work.ts:315-360`); the outcome lands in the action dialog and turn journal, not as an inbox card |
| AI view of the planting decision | no | no | partial | Pest/weed tools group under one domain in the trace with counts and errors only (`decision-trace.ts:173-248`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- Residue is a bare 0-1 number on a chip and a table cell. There is no meter, no band (`clear` / `low` / `caution` / `restricted`), no days-to-safe and no last spray.
- The plant-back days the engine enforces (`carryoverPlantBackDays` = 30 days per unit, `application-constraints.ts:428-445`) are never shown before the player commits; they appear only in a refusal payload.
- The planting preview reads the spray label's plant-back (`labelGateInputs`, `observe.ts:422-455`), not the carryover gate at `field-work.ts:315-360`, so a player can see a green label row and still be refused by residue.
- No earliest safe date is ever rendered. `plantBackWindow` exists but nothing calls it (`pest-plan.ts:768-820`).
- No crop table, and the field picker cannot rank or mark fields by residue (`entity-choices.ts:38-81`), so "what can I plant today" cannot be answered.
- The refusal names a code and a sentence but no alternative crop and no `Wait until day N`; its enabling tool is `advance_one_day` (`field-work.ts:355-358`), which is truthful but doesn't teach patience or rotation.
- Organic matter drives decay (`soil.ts:1334-1353`) but is invisible outside spatial telemetry (`grid-telemetry.tsx:226-246`), so the lesson "more organic matter clears faster" cannot land.
- The spray that caused the residue is not traceable in one list: no product, date, field and cost together. The Records dialog lists ids only (`records-dialog.tsx:24-45`).
- The chip never animates or steps down a band, so there is no sense of the countdown falling.
- The AI trace cannot show the residue, the required wait or the model's choice; it only counts pest-domain calls (`decision-trace.ts:173-248`).

## Proposed UX

- **Residue chip (field card):** `Residue 0.42 · restricted` with a band word and a tiny bar; clicking opens the Soil card. The chip is a button, not a span.
- **Soil card (Pest desk and field detail):** a residue meter with band (`clear`, `low`, `caution`, `restricted`), organic matter %, `days to safe planting: 9`, the last spray (`Glyphosate · Field 4 · day 148 · 2,100¢`), and one line: "More organic matter clears residue faster."
- **Crop table:** crop rows with `Safe today`, `Safe in 9 days`, or `Not recommended`, each with a short reason (`plant-back 12 of 30 days`) and the nearest tolerant crop.
- **Planting dialog:** a plant-back row that is green `Plant-back met` or red `Plant-back not met - 28 days required, 9 days left`, the earliest safe date beside the date input, and the date input bounded from today to that date.
- **Refusal:** stays in the dialog as a row, with `Plant a tolerant crop` and `Wait until day 157` as buttons, and the field unchanged.
- **Spray history:** date, product, field, acres, cost, and a link to the residue it created.
- **Countdown:** the days-left number steps down each day and the band can step down with it; the chip fades when the band reaches `clear`.
- **Empty state:** "No herbicide residue recorded on this field."
- **Primary flow:** residue chip -> Soil card -> crop table -> planting dialog -> green row and receipt, or red row and alternatives -> wait -> chip clears.

## Data and server needs

- Publish `carryoverPlantBackDays` and the field's residue-derived safe day (the engine has both, `application-constraints.ts:428-445`; `plantBackWindow` can consume them, `pest-plan.ts:768-820`) in the field observation.
- Publish the applied day of the last chemical pass so elapsed days and an end date are engine facts, not UI arithmetic (the gate already computes `elapsed` from completed spray orders, `field-work.ts:327-343`).
- Publish organic matter % on the field observation (it is in `field.soil`, used at `agronomy.ts:1501-1504`).
- Publish the crop tolerance list per residue as catalog data; today no crop row can say "not recommended" because no list exists frontend-side.
- Return residue at planting in the completion details so the receipt can state it (the settlement already updates `herbicideCarryover`, `crop-operations.ts:1155-1165`).
- Unify the two plant-back gates (label interval at `observe.ts:422-455` and carryover at `field-work.ts:315-360`) into one published row so the preview and the refusal cannot disagree.
- Keep residue decay and plant-back days as engine rules; the UI shows bands and dates.

## Accessibility

- Keyboard path: residue chip -> Soil card -> crop table -> planting dialog -> date input -> confirm; the generic wizard has no Escape handler or focus return (`game-flows.tsx:252-330`).
- Bands use words and icons; the meter is also numeric, and the days-left value is always text.
- The crop table is a real table with headers and row reasons (`pest-desk.tsx:1184-1284` is the model).
- Units: days, %, ¢, acres.
- Reduced motion: the countdown updates without animation; the chip clears instantly.
- At 360 px the crop table becomes stacked rows and the dialog has no horizontal overflow; rows and confirm keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a spray can persist in soil and that crops differ in tolerance.
- **Likely misconception:** once the spray is done, planting is free. Residue keeps a plant-back window open, and it decays faster with more organic matter.
- **First success:** read the residue chip, open the Soil card, and plant a tolerant crop (or wait) with the plant-back row green.
- **Teaching order:** the residue chip after a spray, the Soil card and crop table, the planting gate, then rotation and organic matter.
- **Safe practice:** the first tainted field is small and the crop table suggests a tolerant crop, so the student can still plant something.

## Usability risks

- **Planting into the restriction window** - prevention: the red row with required and remaining days before confirm; recovery: `Plant a tolerant crop` or `Wait until day 157`.
- **Reading the wait as a bare number** - prevention: every wait carries an end date; recovery: the Soil card counts down and clears the chip.
- **Forgetting which spray caused it** - prevention: the Soil card names the last spray; recovery: the history links each entry to the residue it created.
- **Trusting low organic matter as safe** - prevention: the card warns that low organic matter slows decay; recovery: the crop table recalculates the days.
- **A missing residue reading read as clear** - prevention: an unmeasured field says `residue not measured` and the gate stays closed; recovery: scout or wait for the next reading.
- **A `not recommended` row with no reason** - prevention: every restricted row names the product and the days it still needs; recovery: the row offers the nearest tolerant crop.

## Emotional experience and pacing

- **Before:** mild anxiety at the residue chip in spring.
- **During:** careful comparison of crops and dates.
- **After:** relief when the planting row turns green; patience when waiting is right.
- **Peak and ending:** a legal planting with a receipt is the peak; the chip clearing is the ending. Remove the feeling that the game punishes a forgotten mistake.

## Juice and feedback moments

- **Planting passes the gate** (level 2): the plant-back row turns green and the seed icon lands on the field; reduced motion: instant row change; sound: none.
- **Countdown ticks** (level 1): the days-left number decreases and the band may step down; reduced motion: same; sound: none.
- **Chip clears** (level 1): the residue chip fades from the field card; reduced motion: instant removal; sound: none.

## Open questions

- Does the crop table answer "what can I plant today" fast enough, or should it sort safe-today crops first?
- Is waiting ever engaging, or does it need a parallel task to fill the days?
- Do students connect organic matter to decay speed without a lesson?

## Acceptance criteria

- [ ] A student can see residue and the earliest safe planting date without reading JSON or a tool name.
- [ ] The planting dialog shows the plant-back check and the crop's status before confirming.
- [ ] A restricted planting is refused with the required days, the remaining days and an alternative.
- [ ] A safe planting succeeds and is receipted with the residue at planting.
- [ ] Residue decays visibly over days and clears the chip.
- [ ] The spray that caused the residue is traceable in history.
- [ ] The refusal appears in the journal and changes nothing.
- [ ] No raw tool name, JSON or crop id appears as the only player label.
- [ ] The planting date is bounded to the safe window, and a bare day count is never rendered without an end date; a test names it.
- [ ] An unmeasured residue is never drawn as clear; a test names that the gate stays closed.
- [ ] At 360 px the crop table and dialog have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Residue decay rates, plant-back days per unit and crop tolerance lists are engine and catalog rules (`soil.ts:1334-1353`; `application-constraints.ts:428-445`).
- Organic matter effects on decay are engine calibration (`soil.ts:1334-1353`).
- Injury to a planted crop from carryover is engine yield modelling (`agronomy.ts:1036-1108`).
