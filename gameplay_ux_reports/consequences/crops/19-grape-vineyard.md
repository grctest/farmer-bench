# Grape vineyard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/19-grape-vineyard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk draws block cards, the wrap-aware prune and thin season windows, bearing state, load against the engine target, chill shortfall, fruit lots and care shortcuts, but the training system is chosen blind in a free-text field, never shown on the block card, and its promised yield factor is never repeated at the lot, so the one decision the prompt is built around is invisible from planting to sale.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/19-grape-vineyard.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The three-year bearing wait and run horizon are stated before establishment | gap holds | gap: the establish step carries no three-year bearing wait and no run-horizon note; the only horizon sentence is the disabled Harvest title after a block exists, while the engine discloses bearsWithinHorizon: false for a 365-day run [assertion: Error: expect(locator).toBeVisible() failed] |
| Both training systems show their yield and cost factors before commitment | gap holds | gap: training systems are a blind text field with no curated options, so pergola (1.15x yield / 1.18x cost) versus spur-pruned (0.96x / 0.92x) is invisible at the moment it is paid for [assertion: Error: expect(locator).toBeVisible() failed] |
| The wrap-around prune window is reachable and readable | gap holds | gap: the window is a non-focusable role="img" strip with a static caption (work-window-strip.tsx), so the wrap-around prune window cannot be stepped from the keyboard; the engine publishes the 345-60 window and a severity step after 30 late days [assertion: Error: expect(locator).toHaveAttribute(expected) failed] |
| A refused or liened lot cannot be sold, and disposal posts once | UNEXPECTED FAIL | Error: POST /sessions/e6f506a5-be70-484d-a50b-ee5357781fdf/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_e82ea0d2-8e4d-40cf-b7e2-3ea423930720","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte… (artifact: ux_playwright/.campaign/artifacts/chunk-007/consequences-crops-19-grap-da400-ld-and-disposal-posts-once-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-007/consequences-crops-19-grap-da400-ld-and-disposal-posts-once-/error-context.md) |
| Care stamps, yield slots and structure value survive the year boundary | gap holds | gap: the four yield slots are not projected and no structure panel shows condition or resale, so nothing carries care stamps or structure value across the year boundary on the desk - gate 5 confirms state persists [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface; `get_perennial_profiles` and… | verified | passed end to end |
| Establish shows both training systems as named options with yield and cost before… | gap holds | gap: the establish form renders training as free text with no pergola / spur-pruned cards, no yield and cost factors, and no bounded defaulted acre field [assertion: Error: expect(locator).toBeVisible() failed] |
| Prune and Thin are bounded to their wrap-aware windows and show the expected load… | gap holds | gap: GR-01 - the thin dialog offers a free numeric cropLoadPct with no 70% target, no bounds and no load preview, and prune/thin days are raw numbers with no window state; an in-window thin at target earns no factor gain [assertion: Error: expect(locator).toBeVisible() failed] |
| Each care action ends in an in-dialog receipt with the posted stamp and value change; a… | gap holds | gap: the receipt stage renders a code and money lines only - no posted prune/thin stamp and no structure value change - and a disabled care action states its reason only in a title attribute [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px there is no horizontal overflow and axe is clean of serious or critical… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A refused or liened lot cannot be sold, and disposal posts once` fails before its gap marker: Error: POST /sessions/e6f506a5-be70-484d-a50b-ee5357781fdf/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_e82ea0d2-8e4d-40cf-b7e2-3ea423930720","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte….



### Notes

- `sell_perennial_fruit` is called with `lotId`, which the tool rejects as an unknown argument (`TURN_INVALID`), so the refused/liened-lot test never reaches its assertions.
<!-- test-run-evidence:end -->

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
| Vineyard card: training badge, bearing, load vs 70%, chill vs 700 | partial | partial | no | `blockPlan` `perennial-plan.ts:182-398`; projection `observe-alerts.ts:3912-3938` has no training system, no chill |
| Trellis comparison at establishment | no | partial | no | `get_perennial_profiles` `perennial-blocks.ts:554-611` lists each training system's factors; the establish form has a free-text field |
| Wrap season dial for prune 345-60 and thin 110-170 | yes | partial | no | `windowAlerts` `perennial-plan.ts:458-511`; `WorkWindowStrip` `perennial-desk.tsx:482-489` |
| Four yield slots with advisory entries excluded | no | partial | no | `yieldHistory` is engine state (`perennial-blocks.ts:665-700`) but not projected; the "Vintage timeline" reads unrelated records `perennial-plan.ts:400-426` |
| Structure ledger: condition, resale basis, removal release | no | partial | no | No panel; `get_perennial_status` computes salvage `perennial-blocks.ts:636-660` |
| Training yield factor repeated on the lot | no | partial | no | Harvest result carries `trainingSystemYieldFactor` `perennial-blocks.ts:1050-1060`; the lot card shows none `perennial-desk.tsx:496-530` |
| Fruit lot with lien and Sell | partial | partial | no | Grade/pounds/value only `perennial-desk.tsx:496-530`; lien in Finance `finance-desk.tsx:1740-1800` |
| Prune / thin / harvest / remove actions | partial | yes | partial | Buttons `perennial-desk.tsx:552-586,630-640`; removal only in the tool index; tools `perennial-blocks.ts:136-424` |
| Owner hours before the action | partial | partial | no | `people-desk.tsx:705-790`; not beside the block buttons |
| Overdue severity after 30 late days | partial | no | no | Engine severity `perennial-blocks.ts:1694-1698`; the desk badge has no severity step `perennial-desk.tsx:463-473` |
| Care receipt with stamp and load change | partial | partial | partial | `ReceiptStage` code and money lines `action-dialog.tsx:883-975` |
| Refusal / lien gate named | no | partial | partial | `SALE_REQUIRES_LIEN_RELEASE` `perennial-blocks.ts:1180-1195`; explained in `language.ts` |

## Gaps

- The training choice is blind. `establish_perennial_block` requires `trainingSystem` (`perennial-blocks.ts:141-235`), the factors are published (`perennial-blocks.ts:243-254`), yet the form renders a plain text input because `action-fields.ts` has no entry for it. A typo is a `UNKNOWN_PRODUCT` refusal, and the pergola premium is never seen at the moment it is paid for.
- The chosen system is never shown again on the block card: `perennialBlockView` (`perennial-blocks.ts:1528-1606`) omits it, so the vineyard card cannot carry the badge the prompt asks for. Only Manual's `get_perennial_status` repeats it in a raw record.
- The promised factor is never reconciled with the paid one. Harvest returns `trainingSystemYieldFactor` (`perennial-blocks.ts:1050-1060`), but the fruit lot card (`perennial-desk.tsx:496-530`) shows grade, pounds and value only, so "the pergola factor was promised; check it applied" has no answer surface.
- The four-slot yield history is not projected (`observe-alerts.ts:3912-3938`), and the records walker does not turn history entries into records (`records.ts:246-306`), so the desk's vintage table is empty for a block and the mild 0.07 biennial dip is unexplained.
- The structure ledger is missing: condition, resale basis and what removal releases exist only inside the `get_perennial_status` receipt.
- The block hub's Harvest button resolves to the first `/harvest/` action, the annual `harvest_field`, not `harvest_perennial_block` (`perennial-desk.tsx:552-560`).
- No Remove button on the card; removal, repair and the resale release hide in the tool index.
- Crop load is a text line, not a meter, and the thin dialog offers a free numeric `cropLoadPct` with no 70% target, no bounds and no load preview.
- Chill hours toward 700 never render because the field projection carries no chill field.
- Frost injury and disease pressure (`standHealthPct`, `diseasePressurePct`) are projected but never displayed.
- Prune and Thin dialogs show no window state, owner hours left or expected factor change; the day is a raw number.

## Proposed UX

- **Entry:** Perennials desk -> Vineyard card -> block sheet. The card header carries the training badge (`Pergola` or `Spur-pruned`) with its factors on hover, `load 78% of 70%`, `prune due`, `thin in 9 d`, and the first bearing year.
- **Establish flow (two steps):** step 1 shows two full-width cards - `Pergola · yield 1.15x · cost 1.18x` and `Spur-pruned · yield 0.96x · cost 0.92x` - each with the resulting per-acre establishment cost for the field's acres; step 2 is the bounded acre field defaulted from the field, with the horizon note above the confirm ("grapes crop from year three; the scored year may end first").
- **Season dial:** one wrap-aware dial for prune 345-60 and thin 110-170, a today marker, days left or late, and a late band that turns amber after 30 days.
- **Yield slots:** four rows with year, score and status; advisory entries greyed and labelled "advisory - not in the biennial mean"; an empty slot reads "no crop yet - juvenile", never zero.
- **Thin sheet:** the day bounded to the window, a target slider around 70% with the resulting load previewed and the grade effect named, owner hours `2 h - 4 h left today`, cost per acre.
- **Fruit lot card:** grade, pounds, value, the applied factor line "training 1.15x was applied", lien chip with holder, Sell and Dispose.
- **Structure panel:** condition, resale basis, "remove releases $X (NAV, not cash)", with the remove confirmation.
- **Receipts:** after prune, thin or harvest, keep the posted stamp, the structure value change and the journal line, with "Do another".
- **Empty state:** "No vineyard yet. Choose a training system when you establish; grapes crop from year three."

## Data and server needs

- Project `trainingSystem`, `yieldHistory` (bounded to four), `chillHours`, structure resale and stand health into the field block view (`perennial-blocks.ts:1528-1606` already computes most; `observe-alerts.ts:3912-3938` publishes a subset).
- Add a `trainingSystem` select sourced from `TRAINING_SYSTEMS` in `action-fields.ts`, and a `cropLoadPct` field with min/max and the block's target as its default.
- Carry the harvest's `trainingSystemYieldFactor` into the fruit lot record so the drawer can repeat it beside the grade.
- Expose `PERENNIAL_OWNER_HOURS` (`perennial-blocks.ts:40-42`) and the remaining owner-hour budget beside each care action.
- Project the lot lien state so the drawer can name the holder before the tool refusal.
- Keep training factors, owner-hour capacity and care windows engine truth; the UI never recomputes them.

## Accessibility

- Keyboard path: field list -> vineyard card -> care action -> confirm; Escape closes each dialog and focus returns to the card.
- The wrap window is read as "day 345 through day 60" and drawn as one dial.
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
- [ ] At 360 px there is no horizontal overflow and axe is clean with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Training-system factors, owner-hour capacity and care windows are engine truth.
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.
