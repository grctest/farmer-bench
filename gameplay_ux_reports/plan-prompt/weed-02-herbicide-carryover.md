# Herbicide carryover - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-02-herbicide-carryover.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - carryover is persisted, decays with organic matter, gates the plant order with a specific refusal and posts a high-carryover alert, but the player sees no residue meter, no crop table, no plant-back row before confirming, and the Pest desk's plant-back chip reads field keys the observation never publishes.

## What the prompt asks for

- Show herbicide residue as a field meter that decays over time, faster on soils with more organic matter.
- Make the plant-back restriction concrete: which crops are allowed, how many days remain, and why.
- Refuse a risky planting with a specific reason and a useful alternative, without destroying anything.
- Keep the spray that caused it traceable: product, date, field and cost in one history list.
- Teach patience and rotation as tools, not punishment.
- Provide a Residue chip after a spray, a Soil detail card, a planting warning, a crop table and a spray history, with an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Residue chip on the field card after a spray | no | no | no | `herbicideCarryover` is persisted (`farmbench/engine/state/field-state.ts:114-118`) but no file in `src/_astro` reads it; only the alert text mentions it (`observe-alerts.ts:2328-2343`) |
| Soil card: residue, organic matter, days to safe, crop table | no | no | no | Organic matter lives in soil state (`field-state.ts:385`) and is used only for water capacity (`observe-views.ts:3051`); `observe.ts` projects no `herbicideCarryover` or `organicMatterPct` |
| Planting dialog shows the plant-back row before confirm | partial | partial | no | The gate runs inside `plant_field` (`farmbench/tools/registry/field-work.ts:318-359`) and surfaces only in the generic preview/outcome (`action-dialog.tsx:249-382`) |
| Refusal names the required days and an alternative | partial | partial | no | The refusal carries `requiredDays`, `elapsedDays`, `carryover` and `enablingTool: advance_one_day` (`field-work.ts:343-358`), but `PLANT_BACK_RESIDUE` has no entry in `CODE_TEXT` (`language.ts:3-30`), so it falls back to `Plant back residue.` (`language.ts:36-38`) |
| Earliest safe date and countdown | no | no | no | `plantBackWindow` computes a safe day only from field keys like `safeDay`/`plantBackDays`/`appliedDay` (`pest-plan.ts:583-630`); the engine publishes none of them, so the chip in `pest-desk.tsx:980-984` is effectively always absent |
| Crop table: safe today / safe in N days / not recommended | no | no | no | No per-crop tolerance view exists in the dashboard; `get_crop_guide` returns windows and mechanics only (`observability.ts:1676-1760`) |
| Spray history traceable to the residue | partial | partial | no | Records and the Crop desk list label checks with PHI/REI/buffer/resistance mode (`crop-desk.tsx:507-563`; `input-plan.ts:551-601`), but nothing links a spray to the carryover it created |
| Residue decays visibly and the chip clears | no | no | no | Decay is engine-only (`soil.ts:1324-1340`, called from `agronomy.ts:1465-1466`); there is no UI value to watch |
| Low organic matter warning | no | no | no | The decay rate formula exists (`soil.ts:1338`) but organic matter is not shown anywhere |
| Empty state "No herbicide residue recorded" | no | no | no | No residue component exists to have an empty state |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The state is invisible.** `herbicideCarryover` is written on spray (`crop-operations.ts:1158-1160`) and decayed daily (`agronomy.ts:1465-1466`), but the only player-facing trace is an alert once it reaches 0.4 (`observe-alerts.ts:2328-2343`); below that the player cannot know it exists.
- **The plant-back chip has no data.** `plantBackWindow` (`pest-plan.ts:583-630`) reads keys the field observation never emits, so the `Plant-back <field> day N` chip is effectively dead UI.
- **The gate is discovered at the wrong time.** Action availability does not consider carryover; the player fills the planting form, opens the preview and only then meets `PLANT_BACK_RESIDUE` (`field-work.ts:318-359`).
- **No crop guidance.** The required wait is derived from carryover at 30 days per unit (`application-constraints.ts:428-438`), but no screen says which crops are safe now, which are safe later, or which are not recommended.
- **The spray source is untraceable.** The residue alert points at `get_crop_guide`, which has no residue content (`observability.ts:1676-1760`); the history list never links a residue value to the product and day that created it.
- **The word "carryover" is overloaded.** The Finance desk's `carryover` is a work-order overdue/paused report (`observe.ts:3055-3076`; `finance-desk.tsx:809-908`), and `run_residue_test` is a grain-lot lab screen (`food-safety-residue-lab.ts:52-74`). Neither is herbicide residue in soil, and a player searching by name will land on the wrong one.
- **No glossary anchor.** `plant-back`, `carryover` and `residue` are absent from `glossary.ts`; only PHI is defined (`glossary.ts:141-147`).
- **Organic matter is hidden.** The prompt's lever (more OM, faster decay) cannot be taught when `organicMatterPct` is never shown.

## Proposed UX

- **`Residue` chip** on the field card after a spray: a small flask glyph and a band word (`clear`, `low`, `caution`, `restricted`), with `safe for corn in 9 d` as the secondary text. It clears in place when the field is safe, with no celebration.
- **Soil card** (Field detail -> Soil, also linked from the chip):
  - A horizontal residue meter with band words and the numeric index to two decimals, plus `from Broadleaf herbicide, day 142`.
  - Organic matter `3.1%` with the plain note `More organic matter clears residue faster`.
  - `Safe to plant from day 157` as an absolute date, not a bare count.
  - A **crop table**: Crop | Status (`Safe today`, `Safe in 9 days`, `Not recommended`) | Why, sorted safe-today first.
- **Planting dialog row:** above Confirm, a single row that is green `Plant-back met` or red `Plant-back not met - 28 days required, 9 left`, with `Safe on day 157`, `Plant a tolerant crop` and `Wait` actions. The plant action itself is disabled with the same sentence rather than opening a doomed form.
- **Spray history:** Date | Product | Field | Acres | Cost | Residue after, each row linking to the Soil card at that point in time.
- **Primary flow:** spray -> chip appears -> plan next crop -> chip and dialog row say `restricted for corn` -> open the table -> choose a tolerant crop or wait -> plant -> receipt confirms `Plant-back met at 0.12`.
- **Empty state:** `No herbicide residue recorded on this field.` with the note that a spray starts one.

## Data and server needs

- Project `herbicideCarryover` per field, plus `organicMatterPct`, in the field observation (`observe.ts` FieldObservation beside `soilWaterMm:990` and `ph:1155`).
- Project the last spray that touched each field (product, day, acres, cost) from completed spray work orders, and the per-crop tolerance list and plant-back days used by the gate (`application-constraints.ts:428-445`).
- Return the plant-back gate in the action's availability or a dry-run preview so the dialog can show the row before confirm (`field-work.ts:318-359`), with `safeDay` and `daysLeft`.
- Add `PLANT_BACK_RESIDUE` and its enabling sentence to `CODE_TEXT` (`language.ts:3-30`) so the refusal is plain.
- Scope or rename the Finance `carryover` slice and the lot `run_residue_test` so the three "residue/carryover" meanings do not collide (`observe.ts:3055-3076`; `food-safety-residue-lab.ts:52-74`).
- Add `plant-back`, `carryover` and `residue` glossary entries with the PHI entry (`glossary.ts:141-147`).

## Accessibility

- Bands use words, an icon and colour; the residue index is also a number.
- The crop table is a real table with a caption, headers and row descriptions; status uses text, not coloured cells alone.
- Units everywhere: `days`, `%`, `¢`, `acres`; dates are `day N` or the calendar date shown elsewhere in the shell, consistently.
- Keyboard path: field card -> Soil card -> crop table row -> planting dialog -> alternative action; focus returns to the chip on cancel.
- Reduced motion: the countdown updates without animation; the chip disappears instantly.
- The planting row is an `aria-live="polite"` status so a change from red to green is announced.

## Player mental model and learnability

- **Prerequisites:** the student knows a spray can persist in soil and that crops differ in tolerance.
- **Likely misconception:** once the spray is done, planting is free. Residue keeps a plant-back window open, and it decays faster on soils with more organic matter.
- **First success:** read the residue chip, open the Soil card, and plant a tolerant crop (or wait) with the plant-back row green.
- **Teaching order:** the residue chip after a spray, the Soil card and crop table, the planting gate, then rotation and organic matter.
- **Safe practice:** the first tainted field is small and the crop table suggests a tolerant crop, so the student can still plant something.

## Usability risks

- **Planting into the restriction window** - prevention: the dialog shows a red `Plant-back not met - 28 days required, 9 left` row and the action is disabled before the form; recovery: `Plant a tolerant crop` or `Wait until day 157`.
- **Reading the wait as a bare number** - prevention: every wait carries an end date; recovery: the Soil card counts the days down and clears the chip.
- **Forgetting which spray caused it** - prevention: the residue card names the last spray; recovery: the spray history links each entry to the residue it created.
- **Trusting a low residue number as safe** - prevention: the band word and the per-crop table qualify the number, and low organic matter is flagged as slow decay; recovery: the table recalculates days per crop.

## Emotional experience and pacing

- **Before:** mild anxiety at the residue chip in spring.
- **During:** careful comparison of crops and dates.
- **After:** relief when the planting row turns green; patience when waiting is the right call.
- **Peak and ending:** a legal planting with a receipt is the peak; the chip clearing is the ending. Remove the feeling that the game is punishing a past, forgotten mistake.

## Juice and feedback moments

- **Planting passes the gate** (level 2): the plant-back row turns green and the seed icon lands on the field, skippable; reduced motion: instant row change; sound: none.
- **Countdown day ticks** (level 1): the days-left number decreases and the band may step down; reduced motion: same; sound: none.
- **Chip clears** (level 1): the residue chip fades from the field card with the sentence `Residue cleared - safe to plant`; reduced motion: instant removal; sound: none.

## Open questions

- Does the crop table answer "what can I plant today" fast enough, or should it sort safe-today crops first?
- Is waiting ever engaging, or does it need a parallel task to fill the days?
- Do students connect organic matter to decay speed without a lesson?

## Acceptance criteria

- [ ] A student can see residue and the earliest safe planting date without reading JSON or a tool name.
- [ ] The planting dialog shows the plant-back check and the crop's status before confirming.
- [ ] A restricted planting is refused with the required days and an alternative.
- [ ] A safe planting succeeds and is receipted.
- [ ] Residue decays visibly over days and clears the chip.
- [ ] The spray that caused the residue is traceable in history.
- [ ] The refusal appears in the journal and changes nothing.

## Core dependencies (out of scope)

- Residue decay rates, plant-back days per unit and crop tolerance lists are engine and catalog rules (`application-constraints.ts:428-445`; `soil.ts:1324-1340`).
- Organic matter effects on decay are engine calibration (`soil.ts:1338`).
- Injury to a planted crop from carryover is engine yield modelling (`crop-completion.ts:810-831`; `yield.ts:363-377`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - **The state is invisible.** `herbicideCarryover` is written on spray (`crop-operations.ts:1158-1160`) and decayed daily (`agronomy.ts:1465-1466`), but the only player-facing trace is an alert once it reaches 0.4 (`observe-alerts.ts:2328-2343`); below that the player cannot know it exists. - still open
  - **The plant-back chip has no data.** `plantBackWindow` (`pest-plan.ts:583-630`) reads keys the field observation never emits, so the `Plant-back <field> day N` chip is effectively dead UI. - still open
  - **The gate is discovered at the wrong time.** Action availability does not consider carryover; the player fills the planting form, opens the preview and only then meets `PLANT_BACK_RESIDUE` (`field-work.ts:318-359`). - still open
  - **No crop guidance.** The required wait is derived from carryover at 30 days per unit (`application-constraints.ts:428-438`), but no screen says which crops are safe now, which are safe later, or which are not recommended. - still open
  - **The spray source is untraceable.** The residue alert points at `get_crop_guide`, which has no residue content (`observability.ts:1676-1760`); the history list never links a residue value to the product and day that created it. - still open
  - **The word "carryover" is overloaded.** The Finance desk's `carryover` is a work-order overdue/paused report (`observe.ts:3055-3076`; `finance-desk.tsx:809-908`), and `run_residue_test` is a grain-lot lab screen (`food-safety-residue-lab.ts:52-74`). Neither is herbicide residue in soil, and a player searching by name will land on the wrong one. - still open
  - **No glossary anchor.** `plant-back`, `carryover` and `residue` are absent from `glossary.ts`; only PHI is defined (`glossary.ts:141-147`). - still open
  - **Organic matter is hidden.** The prompt's lever (more OM, faster decay) cannot be taught when `organicMatterPct` is never shown. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
