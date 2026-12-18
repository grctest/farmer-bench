# Herbicide carryover - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/weed-02-herbicide-carryover.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - a carryover refusal really protects planting, and the label plant-back wait is now legible as a countdown in the Crop protection Review, the crop-season preview and the sprayer care card, but residue itself is still a bare 0-1 number: there is no Soil card, meter, band, days-to-safe or last spray, no crop table, no end date anywhere, and no player-readable spray history. The field-card `Carryover` chip reads `herbicideCarryover`, a key the turn observation does not publish, so the only live residue surface is the Weed screen's alert-driven column (>= 0.4). The refusal names the required days but offers no alternative crop and no safe date.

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
| Residue chip on the field card | no | no | no | `fieldRisk` builds a `Carryover` chip from `field.herbicideCarryover` (`crop-plan.ts:338-348`) and renders it as a non-interactive span (`crop-desk.tsx:192-219`, `1867-1876`), but the observation never publishes that key: the field row is `projectFieldBlocks` plus `fieldDecisionProjection` (`observe-views.ts:3335-3340`, `observe-alerts.ts:3427-4067`) and neither carries it; only `get_field_status` (`observability.ts:973`) and the >= 0.4 alert (`observe-alerts.ts:2571-2586`) do |
| Residue card with band, organic matter, days remaining and last spray | no | no | no | No Soil card exists. Organic matter % appears only as a spatial layer name (`grid-telemetry.tsx:227`, `247`) or as an lb/ac credit (`crop-desk.tsx:895-897`, `1264`), not on the field read. The Weed screen shows `carryover.toFixed(2)` from an alert (`pest-desk.tsx:1281-1285`; `pest-plan.ts:1569-1577`) |
| Crop table: safe today / safe in N days / not recommended, with reasons | no | no | no | Nothing lists crops against residue; the planting field picker carries no carryover (`entity-choices.ts:39-82`) |
| Planting dialog with a green/red plant-back row | partial | partial | no | The crop-season preview prints `plantBackGate` (`crop-season-wizard.tsx:47-54`; `season-plan.ts:187-193`) from the observation's `labelGateInputs` (`observe.ts:432-455`, published at `704`), and the protection Review repeats it (`pest-desk.tsx:1638-1654`). This is the spray label interval, not the carryover gate |
| Risky planting refused with required days and an alternative | partial | partial | no | `plant_field` refuses with outer code `PRECONDITION_FAILED` and `code: PLANT_BACK_RESIDUE`, `requiredDays`, `elapsedDays`, `carryover`, `enablingTool: advance_one_day` (`field-work.ts:320-361`). The banner headline is the generic code (`outcome-banner.tsx:451-461`); no crop alternative and no wait-until date exist |
| Earliest safe date always shown with the wait | no | no | no | The `Clock` shows days left or an interval, never a calendar day (`game-ui.tsx:752-813`); the stored `plantBackUntilDay` (`crop-operations.ts:1146-1162`) is not projected to the client, and `plantBackWindow` is still exported but called nowhere (`pest-plan.ts:768-815`) |
| Spray history: product, date, field, cost | partial | partial | no | `context.records` exist, but the Records dialog is still an id browser with a kind filter and search (`records-dialog.tsx:17-55`, `83-91`); the sprayer card shows current tank residue, storage and notices, not past applications (`sprayer-hygiene-card.tsx:210-247`) |
| Decay visible over days and chip clearing | partial | partial | no | The chip value would recompute per observation (`crop-plan.ts:338-348`); decay is nightly and organic-matter driven (`agronomy.ts:1493-1497`; `soil.ts:1337-1354`), but there is no countdown, trend or band step |
| Organic matter effect explained | no | no | no | Decay uses `organicMatterPct` (`soil.ts:1337-1354`) yet no surface explains it, and the value is not on the field read |
| Empty state | partial | partial | no | The Weed screen's "No weed pressure or carryover reported" (`pest-desk.tsx:1186-1190`); no field-level "no residue" card |
| Refusal in journal and no state change | partial | partial | no | The refusal returns the same state (`field-work.ts:346-360`); the outcome lands in the action dialog and turn journal via `OutcomeBanner`, not as an inbox card |
| AI view of the planting decision | no | no | partial | Pest/weed tools group under one domain with counts and errors only (`decision-trace.ts:175-246`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- Still open: residue is a bare 0-1 number in a table cell. There is no meter, no band (`clear` / `low` / `caution` / `restricted`), no days-to-safe and no last spray.
- Still open: the plant-back days the engine enforces (`carryoverPlantBackDays` = 30 days per unit, `application-constraints.ts:425-435`) are never shown before the player commits; they appear only in the refusal payload.
- Still open: the planting preview reads the spray label's plant-back stamps (`observe.ts:444-450`), not the carryover gate (`field-work.ts:320-361`), so a player can see a green plant-back row and still be refused by residue.
- Still open: no earliest safe date is ever rendered. `plantBackWindow` exists but nothing calls it (`pest-plan.ts:768-815`), and the engine's `plantBackUntilDay` is not projected.
- Still open: no crop table, and the field picker cannot rank or mark fields by residue (`entity-choices.ts:39-82`), so "what can I plant today" cannot be answered.
- Still open: the refusal names required and elapsed days but no alternative crop and no `Wait until day N`; its enabling tool is `advance_one_day` (`field-work.ts:357`).
- Still open: organic matter drives decay (`soil.ts:1352`) but is invisible on the field read, so "more organic matter clears faster" cannot land.
- Still open: the spray that caused the residue is not traceable in one list. The Records dialog lists ids (`records-dialog.tsx:17-55`).
- Still open: the chip never steps down a band or animates, so there is no sense of a countdown falling.
- Still open: the AI trace cannot show the residue, the required wait or the model's choice (`decision-trace.ts:175-246`).
- (new finding) The field-card `Carryover` chip is wired to a key the observation does not publish (`crop-plan.ts:338-348` against `observe-views.ts:3335-3340` and `observe-alerts.ts:3427-4067`; grep finds no `herbicideCarryover` in the app or observation projections). The old report treated the chip as live; today it renders nothing, and residue reaches the UI only through the >= 0.4 alert.
- (new) The Weed screen's carryover column is alert-gated at `>= 0.4` (`observe-alerts.ts:2571-2572`), so a field at 0.39 reads `not reported` with no indication that residue exists.
- (new) Two chips in the same field risk strip are named almost identically: `Carryover` for herbicide residue (`crop-plan.ts:338-348`) and `Residue` for crop residue in kg/ha (`crop-plan.ts:366-375`). A student cannot tell which residue is which.
- (new) The specific refusal is buried: the outer code is `PRECONDITION_FAILED` (`field-work.ts:346-360`), and `PLANT_BACK_RESIDUE` plus the day counts appear only as detail rows (`outcome-banner.tsx:596-609`), not in the headline (`451-461`).
- (new) The action dialog's buttons are `size="sm"`/`xs`, i.e. 24-28 px (`button.tsx:21-30`), below the 44 px target; the crop table does not exist, so its 360 px criterion is untested rather than met.

No prior gap is fully closed. The one movement is the label plant-back clock in the protection Review, the crop-season preview and the sprayer card (`pest-desk.tsx:1638-1654`, `season-plan.ts:187-193`, `sprayer-hygiene-card.tsx:210-238`): it is a real day count, but it is not the carryover gate and it has no end date.

## Proposed UX

- **Residue chip (field card):** `Residue 0.42 · restricted` with a band word and a tiny bar; clicking opens the Soil card. The chip is a button, not a span, and it must read a value the observation actually publishes.
- **Soil card (Pest desk and field detail):** a residue meter with band (`clear`, `low`, `caution`, `restricted`), organic matter %, `days to safe planting: 9`, the last spray (`Glyphosate · Field 4 · day 148 · 2,100¢`), and one line: "More organic matter clears residue faster."
- **Crop table:** crop rows with `Safe today`, `Safe in 9 days`, or `Not recommended`, each with a short reason (`plant-back 12 of 30 days`) and the nearest tolerant crop.
- **Planting dialog:** a plant-back row that is green `Plant-back met` or red `Plant-back not met - 28 days required, 9 days left`, the earliest safe date beside the date input, and the date input bounded from today to that date.
- **Refusal:** stays in the dialog as a row headed by `Plant-back not met`, with `Plant a tolerant crop` and `Wait until day 157` as buttons, and the field unchanged.
- **Spray history:** date, product, field, acres, cost, and a link to the residue it created.
- **Countdown:** the days-left number steps down each day and the band can step down with it; the chip fades when the band reaches `clear`.
- **Empty state:** "No herbicide residue recorded on this field."
- **Primary flow:** residue chip -> Soil card -> crop table -> planting dialog -> green row and receipt, or red row and alternatives -> wait -> chip clears.

## Data and server needs

- Project `herbicideCarryover` (and `plantBackUntilDay`/`plantBackUntilYear`) into the field observation; today only `get_field_status` (`observability.ts:973`) and the alert (`observe-alerts.ts:2571-2586`) carry residue, and no surface reads `get_field_status`.
- Publish organic matter % on the field read (`field.soil.organicMatterPct` exists engine-side and drives decay, `soil.ts:1337-1354`).
- Publish `carryoverPlantBackDays` and the field's residue-derived safe day (`application-constraints.ts:425-435`; `plantBackWindow` can consume them, `pest-plan.ts:768-815`) as one engine fact.
- Publish the crop tolerance list per residue as catalog data; no crop row can say `not recommended` today.
- Return residue at planting in the completion details so the receipt can state it (settlement already writes `herbicideCarryover`, `crop-operations.ts:1164-1173`).
- Unify the two plant-back gates (label interval, `observe.ts:432-455`, and carryover, `field-work.ts:320-361`) into one published row so the preview and the refusal cannot disagree.
- Keep residue decay and plant-back days as engine rules; the UI shows bands and dates.

## Accessibility

- Keyboard path: residue chip -> Soil card -> crop table -> planting dialog -> date input -> confirm. The chip is a span, and the action dialog's focus trap restores focus on close (`action-dialog.tsx:166`; `use-focus-trap.ts:54-57`) but Escape only prompts to discard a dirty form (`action-dialog.tsx:262-271`), it does not close a clean dialog.
- Bands use words and icons; the meter is also numeric, and the days-left value is always text (`Clock`, `game-ui.tsx:752-813`).
- The Weed screen table is a real table with a caption and headers (`pest-desk.tsx:1193-1220`) and is the model for a crop table.
- Units: days, %, ¢, acres. The residue value has no unit or band today.
- Reduced motion: the countdown updates without animation; the chip clears instantly.
- At 360 px the Weed screen scrolls horizontally (`pest-desk.tsx:1192-1193`) and buttons are 28 px tall (`button.tsx:21-30`).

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
- **A green label row and a red carryover refusal** - prevention: one unified gate row; recovery: the refusal repeats the same numbers the preview showed.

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
- [ ] The chip renders from a published observation value; a test fails if the key is dropped from the projection again.
- [ ] At 360 px the crop table and dialog have no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Residue decay rates, plant-back days per unit and crop tolerance lists are engine and catalog rules (`soil.ts:1337-1354`; `application-constraints.ts:425-435`).
- Organic matter effects on decay are engine calibration (`soil.ts:1337-1354`).
- Injury to a planted crop from carryover is engine yield modelling (`yield.ts:367-381`; `crop-completion.ts:856`).
