# Grape vineyard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/19-grape-vineyard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk draws block cards, the wrap-aware prune and thin windows, bearing state, load against the engine target, chill when a row carries it, fruit lots and care shortcuts, but the training system is still chosen blind in a free-text field, never shown on the block card, and its promised yield factor is never repeated at the lot, so the one decision the prompt is built around is invisible from planting to sale.

## Since the last report

> Static reading only this pass: no tests, build or type-check were run (compute constraint), so each classification cites the current tree rather than a fresh run.

- **Partly fixed - vineyard card: training badge, bearing, load vs 70%, chill vs 700.** Bearing, age and the crop-load text with the engine target render (`perennial-plan.ts:207-215,260-297`, `perennial-desk.tsx:594-614`), and the server now projects `cropLoadPct`, `targetCropLoadPct`, prune/thin stamps and the horizon (`observe-alerts.ts:3908-3927`). There is still no training badge and no chill: the grape profile's 700 chill hours (`perennial-blocks.ts:132`) are never in the field row.
- **Remains - trellis comparison at establishment.** `establish_perennial_block` declares `trainingSystem` as a plain string (`src/farmbench/tools/registry/perennial-blocks.ts:148-199`) and `get_perennial_profiles` lists each system's yield and cost factor (`596-601`), but `action-fields.ts` has no option entry, so pergola versus spur-pruned is a text box at the moment it is paid for.
- **Remains - wrap season dial for prune 345-60 and thin 110-170.** `WorkWindowStrip` draws the bands and today marker (`work-window-strip.tsx:43-70`) from `windowAlerts` (`perennial-plan.ts:460-514`, `perennial-desk.tsx:451-492`), but it is a non-focusable `role="img"` with a static caption, so the wrap cannot be stepped by keyboard.
- **Remains - four yield slots with advisory entries excluded.** `yieldHistory` is engine state (`perennial-blocks.ts:451,1497-1505`) not published to the desk; the records walker drops id-less entries (`records.ts:245-306`) and the Vintage timeline reads unrelated year records (`perennial-plan.ts:402-428`).
- **Remains - structure ledger: condition, resale basis, removal release.** No panel exists (`perennial-desk.tsx:530-640` has no structure or Remove section); salvage is only inside `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:638-641`).
- **Remains - training yield factor repeated on the lot.** Harvest returns `trainingSystemYieldFactor` (`perennial-blocks.ts:1105`), but the lot card shows grade, pounds and value only (`perennial-desk.tsx:494-528`), so a promised factor that did not apply has no answer surface.
- **Remains - fruit lot with lien and Sell.** The lot card has no lien chip and no Sell button (`perennial-desk.tsx:494-528`); the lien only surfaces as an engine refusal (`perennial-blocks.ts:1182-1185`).
- **Remains - prune / thin / harvest / remove actions.** Prune, thin and harvest buttons exist (`perennial-desk.tsx:624-634`); Remove is absent; the Harvest button resolves to the first `/harvest/` action (`551-553`), which can be the annual `harvest_field`.
- **Remains - owner hours before the action.** `PERENNIAL_OWNER_HOURS` is published (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`) and the People desk shows the budget (`people-desk.tsx:735-736`), but no care button shows hours left.
- **Remains - overdue severity after 30 late days.** The engine steps severity (`perennial-blocks.ts:1695`) and carries the window and next open day (`1691-1700`); the desk badge shows only days to close or days late (`perennial-desk.tsx:461-478`).
- **Remains - care receipt with stamp and load change.** Prune/thin return only `{ fieldId, costCents }` (`perennial-blocks.ts:643`), so the generic receipt (`action-dialog.tsx:1043-1133`, `settlement-preview.ts:37-50`) cannot show the posted stamp or the load change.
- **Remains - refusal / lien gate named.** The engine code exists (`perennial-blocks.ts:1182-1185`) with plain-language text (`language.ts:132-134`), but no lot surface names it before the call.
- **Remains - GR-01 thin dialog.** `cropLoadPct` is a plain required number in the schema (`src/farmbench/tools/registry/perennial-blocks.ts:311,328-329`) with no 70% target, no bounds and no load preview; the engine validates 0-100 later (`579-581`). The target is only a plan line when the block row carries it (`perennial-plan.ts:260-297`).
- **Remains - chill hours toward 700 never render.** `perennial-plan.ts:217-258` can read chill fields, but the projection omits them (`observe-alerts.ts:3908-3927`).
- **Remains - frost and disease pressure are projected but not displayed.** `perennialBlockView` computes `standHealthPct` and `diseasePressurePct` (`perennial-blocks.ts:1535-1536,1573-1577`); the field projection forwards neither and no `_astro` file reads the names.
- **Remains - the sell lot argument mismatch.** The handler accepts `lotId` or `lot_id` (`perennial-blocks.ts:433`), but the published schema declares only `lot_id` under `additionalProperties: false` (`docs/reference/tools/field-work-19.json:105-168`) - the same `Unknown argument lotId` failure as the last run.
- **Partly fixed - the horizon note.** `horizonYears`/`bearsWithinHorizon` are now projected (`observe-alerts.ts:3913-3914`) and a payback alert is merged into views (`observe-views.ts:5049-5050`), but the establish step shows none of it and only the disabled Harvest title carries a sentence (`perennial-desk.tsx:627-633`).
- **Newly found - the harvest action takes no crew.** The prompt asks for a crew picker, but `harvest_perennial_block`'s schema declares only `fieldId`, `field_id` and `dry_run` (`src/farmbench/tools/registry/perennial-blocks.ts:367-389`); owner hours are charged internally instead.
- **Newly found - the training system is absent from the block view, and the lot card prints raw identity.** `perennialBlockView`'s return type lists crop, age, bearing, load, health, stamps, horizon and next tool (`perennial-blocks.ts:1528-1545`) but not `trainingSystem`, so even a future badge has no field to read; the `FRUIT-…` id and raw `productId` stay on the lot card (`perennial-desk.tsx:502,508`) although the prompt keeps lot ids in a title or drawer.

## What the prompt asks for

- A block layout: acres, training system, age, load against 70%, prune and thin stamps, four yield slots, structure resale, cash, NAV.
- Named weak points: prune outside 345-60, thin outside 110-170, an overload, a frost night, a skipped bearing year, a claimed training factor that never applied, a lien or relabel.
- A first mark: the stamp, the load, the record, the `FRUIT-<fieldId>-<year>` lot, structure condition, the ledger line.
- The build-up: x0.85 unpruned, the overload term, the mild 0.07 biennial correction, the training yield factor, the age term inside the clamp.
- The reach: structure NAV, owner hours, other blocks, the lot, liens, the next use of the field.
- Carryover: stamps, four history slots, age, condition, resale, an unharvested year.
- Early warning: overdue prune or thin, expected window, next open day, a severity step after 30 late days, the enabling tool.
- Paid repair: prune, thin, harvest, sell, repair, remove - once each, no free restoration.
- The gate: refused grades stay refused, liens stop sales, disposal costs money; each ledger line once.
- Establish as a two-step choice: pergola versus spur-pruned as named cards with side-by-side yield and cost, then acres defaulted from the field.
- Prune and thin as a single wrap-aware day control with the expected load effect beside it.
- A fruit lot card that repeats the applied training factor beside the grade, so a promised factor that did not apply is visible.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Vineyard card: training badge, bearing, load vs 70%, chill vs 700 | partial | partial | no | `blockPlan` `perennial-plan.ts:184-400`; projection `observe-alerts.ts:3908-3927` has no training system and no chill |
| Trellis comparison at establishment | no | partial | no | `get_perennial_profiles` `src/farmbench/tools/registry/perennial-blocks.ts:555-607`; establish schema `142-237`; no frontend option |
| Wrap season dial for prune 345-60 and thin 110-170 | yes | partial | no | `windowAlerts` `perennial-plan.ts:460-514`; `WorkWindowStrip` `perennial-desk.tsx:480-487` |
| Four yield slots with advisory entries excluded | no | partial | no | `yieldHistory` `perennial-blocks.ts:451,1497-1505`; not projected; vintage table `perennial-plan.ts:402-428` |
| Structure ledger: condition, resale basis, removal release | no | partial | no | `get_perennial_status` `src/farmbench/tools/registry/perennial-blocks.ts:638-641`; remove `508-550` |
| Training yield factor repeated on the lot | no | partial | no | Harvest data `perennial-blocks.ts:1105`; lot card `perennial-desk.tsx:494-528` |
| Fruit lot with lien and Sell | partial | partial | no | Lots `perennial-desk.tsx:494-528`; lien `perennial-blocks.ts:1182-1185` |
| Prune / thin / harvest / remove actions | partial | yes | partial | Buttons `perennial-desk.tsx:624-634`; tools `src/farmbench/tools/registry/perennial-blocks.ts:242-420,508-550` |
| Owner hours before the action | partial | partial | no | `PERENNIAL_OWNER_HOURS` `src/farmbench/tools/registry/perennial-blocks.ts:31-33`; `people-desk.tsx:735-736` |
| Overdue severity after 30 late days | partial | no | no | Engine `perennial-blocks.ts:1695`; badge `perennial-desk.tsx:461-478` |
| Care receipt with stamp and load change | partial | partial | partial | `perennial-blocks.ts:643`; `action-dialog.tsx:1043-1133` |
| Refusal / lien gate named | no | partial | partial | Engine `perennial-blocks.ts:1182-1185`; `language.ts:132-134` |

## Gaps

- The training choice is blind. `establish_perennial_block` requires `trainingSystem` (`src/farmbench/tools/registry/perennial-blocks.ts:148-199`), the factors are published (`596-601`), yet the form renders a plain text input because `action-fields.ts` has no entry for it. A typo is an `UNKNOWN_PRODUCT` refusal, and the pergola premium is never seen at the moment it is paid for.
- The chosen system has no labelled badge: `blockPlan` never renders it and the field projection omits it from `perennialBlockView`'s return (`perennial-blocks.ts:1524-1602`), so the vineyard card cannot carry the badge the prompt asks for. Only Manual's `get_perennial_status` repeats it in a raw record (`src/farmbench/tools/registry/perennial-blocks.ts:618-677`).
- The promised factor is never reconciled with the paid one. Harvest returns `trainingSystemYieldFactor` (`perennial-blocks.ts:1105`), but the fruit lot card shows grade, pounds and value only, so "the pergola factor was promised; check it applied" has no answer surface.
- The four-slot yield history is not projected, and the records walker does not turn history entries into records, so the desk's vintage table is empty for a block and the mild 0.07 biennial dip is unexplained.
- The structure ledger is missing: condition, resale basis and what removal releases exist only inside the `get_perennial_status` receipt.
- The block hub's Harvest button resolves to the first `/harvest/` action, not `harvest_perennial_block` (`perennial-desk.tsx:551-553`).
- No Remove button on the card; removal, repair and the resale release hide in the tool index.
- Crop load is a text line, not a meter, and the thin dialog offers a free numeric `cropLoadPct` with no 70% target, no bounds and no load preview.
- Chill hours toward 700 never render because the field projection carries no chill field.
- Frost injury and disease pressure are projected by `perennialBlockView` but never displayed.
- Prune and Thin dialogs show no window state, owner hours left or expected factor change; the day is a raw number.
- The sell tool's camelCase lot argument is rejected by its own published schema.

## Proposed UX

- **Entry:** Perennials desk -> Vineyard card -> block sheet. The card header carries the training badge (`Pergola` or `Spur-pruned`) with its factors, `load 78% of 70%`, `prune due`, `thin in 9 d`, and the first bearing year.
- **Establish flow (two steps):** step 1 shows two full-width cards - `Pergola · yield 1.15x · cost 1.18x` and `Spur-pruned · yield 0.96x · cost 0.92x` - each with the resulting per-acre establishment cost for the field's acres; step 2 is the bounded acre field defaulted from the field, with the horizon note above the confirm ("grapes crop from year three; the scored year may end first").
- **Season dial:** one wrap-aware dial for prune 345-60 and thin 110-170, a today marker, days left or late, and a late band that turns amber after 30 days, operable by keyboard.
- **Yield slots:** four rows with year, score and status; advisory entries greyed and labelled "advisory - not in the biennial mean"; an empty slot reads "no crop yet - juvenile", never zero.
- **Thin sheet:** the day bounded to the window, a target slider around 70% with the resulting load previewed and the grade effect named, owner hours `2 h - 4 h left today`, cost per acre.
- **Fruit lot card:** grade, pounds, value, the applied factor line "training 1.15x was applied", lien chip with holder, Sell and Dispose.
- **Structure panel:** condition, resale basis, "remove releases $X (NAV, not cash)", with the remove confirmation.
- **Receipts:** after prune, thin or harvest, keep the posted stamp, the structure value change and the journal line, with "Do another".
- **Empty state:** "No vineyard yet. Choose a training system when you establish; grapes crop from year three."

## Data and server needs

- Project `trainingSystem`, `yieldHistory` (bounded to four), `chillHours`, structure resale and stand health into the field block view (`perennialBlockView` `perennial-blocks.ts:1524-1602` already computes most; `observe-alerts.ts:3908-3927` publishes a subset).
- Add a `trainingSystem` select sourced from `TRAINING_SYSTEM_FACTORS` in `action-fields.ts`, and a `cropLoadPct` field with min/max and the block's target as its default.
- Carry the harvest's `trainingSystemYieldFactor` into the fruit lot record so the drawer can repeat it beside the grade.
- Expose `PERENNIAL_OWNER_HOURS` (`src/farmbench/tools/registry/perennial-blocks.ts:31-33`) and the remaining owner-hour budget beside each care action.
- Project the lot lien state so the drawer can name the holder before the tool refusal, and align the sell schema with the handler's `lotId` alias.
- Keep training factors, owner-hour capacity and care windows engine truth; the UI never recomputes them.

## Accessibility

- Keyboard path: field list -> vineyard card -> care action -> confirm; Escape closes each dialog and focus returns to the card.
- The wrap window is read as "day 345 through day 60" and drawn as one dial that is keyboard-operable.
- Load, chill hours, pounds and dollars are tabular with units.
- Overdue and juvenile states are icon plus words.
- Reduced motion: the structure-value trace jumps to its final figure; no flashing on frost.
- At 360 px the training comparison stacks as two full-width cards with no horizontal overflow; the dial stays readable as a text range, and axe is clean in the establish dialog.

## Player mental model and learnability

- **Prerequisites:** vines are woody perennials; training shapes the plant; pruning and thinning set the crop.
- **Likely misconception:** "the training system is a cosmetic skin." The establish dialog shows pergola and spur-pruned yield and cost as a real trade-off.
- **First success:** choosing a system and finishing the first prune and thin inside their windows.
- **Teaching order:** training choice -> season dial -> prune -> thin -> load -> first crop -> lot -> lien -> structure.
- **Safe practice:** practice block; the comparison is previewed and the horizon note stays visible.

## Usability risks

- **Training is picked for looks** - prevention: the comparison shows both yield and cost factors before commitment; recovery: `get_perennial_profiles` repeats the trade-off later.
- **The wrap prune window is missed** - prevention: the dial shows both ends and the next open day; recovery: a late prune with the penalty named.
- **Crop load is mistaken for a score** - prevention: "target 70%" with the overload direction spelled out; recovery: thinning eases the bar with the grade effect shown.
- **Structure resale is mistaken for cash** - prevention: it is labelled NAV; recovery: the removal ticket shows the resale basis.
- **Trust risk: a training factor is shown but never consumed** - prevention: the lot card repeats the applied factor beside the grade; recovery: the profile tool repeats the engine value.
- **The prune is disabled with no reason** - prevention: the button states "out of window - opens day 345" or "needs 2 owner hours" in text; recovery: the message offers the late-prune penalty path.

## Emotional experience and pacing

- **Before:** the pleasure of planning a long-lived planting.
- **During:** deliberate, hands-on vine work across two seasons.
- **After:** quiet pride in a mature vineyard; a wince at a missed window.
- **Peak and ending:** the first bearing crop is the peak; selling or removing the block is the ending. Remove the feeling that the training choice was a coin flip.

## Juice and feedback moments

- **Trellis goes in** (level 2): the rows draw in the chosen style and structure value posts; reduced motion: static rows; sound: a wooden tap, opt-in.
- **Dormant prune** (level 1): the overdue chip clears and the block looks ordered; reduced motion: static; sound: none.
- **Load eased by thinning** (level 1): the meter steps toward 70%; reduced motion: final bar; sound: none.
- **First bearing crop** (level 3): the lot card opens with its grade and the training payoff is visible; reduced motion: static lot; sound: a warm low chime, opt-in.

## Open questions

- Can the training system ever be changed, or is it a permanent identity of the block?
- Should the vineyard hint at a future wine enterprise, or stay strictly a fruit lot?
- Is the 0.07 biennial dip worth surfacing, or does it only confuse?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] Both training systems show their yield and cost factors before commitment.
- [ ] The wrap-around prune window is reachable and readable.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield slots and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `get_perennial_profiles` and block ids stay in a title.
- [ ] Establish shows both training systems as named options with yield and cost before commitment; acres are bounded and defaulted.
- [ ] Prune and Thin are bounded to their wrap-aware windows and show the expected load effect beside the choice.
- [ ] Each care action ends in an in-dialog receipt with the posted stamp and value change; a disabled action states its reason in text.
- [ ] The training factor applied at harvest is readable on the lot.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Training-system factors, owner-hour capacity and care windows are engine truth.
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.
