# Apple orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/18-apple-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk already lists blocks, draws the wrap-around prune and thin windows with a today marker, shows bearing state, crop load against the engine target, chill shortfall, frost warnings, fruit lots and prune/thin/harvest shortcuts, but the training-system comparison, horizon note before establishment, biennial strip from real yield history, load meter, structure resale, lien on the lot and in-dialog care receipts are missing or mis-wired.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/18-apple-orchard.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 199 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The four-year bearing wait and the run horizon are stated before establishment | gap holds | gap: the establish dialog states neither the four-year bearing wait nor the run horizon; the only horizon sentence is the disabled Harvest title on the block hub after a block exists (perennial-desk.tsx:633-639), while the engine discloses bearsWithinHorizon: false for a 365-day run [assertion: Error: expect(locator).toBeVisible() failed] |
| The wrap-around prune window is usable by keyboard and readable in words | gap holds | gap: the window is drawn as a non-focusable role="img" strip with a static caption (work-window-strip.tsx), so there is no keyboard control to step the wrap-around prune window; the engine does publish the window and a severity step after 30 late days [assertion: Error: expect(locator).toHaveAttribute(expected) failed] |
| A skipped prune or an overload visibly lowers the harvest factor | gap holds | gap: crop load is a text line with an over-target warning, not a meter, and no harvest-factor change from a skipped prune or an overload is shown - the engine applies x0.85 for a missed prune and up to x0.75 for an overload inside the 0.6-1.2 clamp [assertion: Error: expect(locator).toBeVisible() failed] |
| The biennial swing is explained rather than appearing as random loss | gap holds | gap: AP-04 - yieldHistory is engine state that perennialBlockView never publishes, so the vintage timeline is empty for a normal block and the 0.18 swing reads as bad luck; advisory rows can also evict real history from the bounded four-entry list [assertion: Error: expect(locator).toBeVisible() failed] |
| A refused or liened fruit lot cannot be sold, and disposal posts once | UNEXPECTED FAIL | Error: POST /sessions/54fdfd2f-08f3-4c03-b935-8adf07864cde/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_c93ce457-686f-47a7-bf9f-ba8d82acdcda","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte… (artifact: ux_playwright/.campaign/artifacts/chunk-007/consequences-crops-18-appl-a23af-ld-and-disposal-posts-once-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-007/consequences-crops-18-appl-a23af-ld-and-disposal-posts-once-/error-context.md) |
| Care stamps, yield history, structure condition and resale survive the year boundary | gap holds | gap: no structure panel shows condition or resale, yield history is not projected, and care stamps are not carried across the year boundary on the desk - gate 5 confirms the block, structure resale and four-season history persist in state [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface; `establish_perennial_block`… | verified | passed end to end |
| Establish shows training systems as named options with their effects, acres bounded and… | gap holds | gap: training systems are a blind text field - action-fields.ts has no curated options, so the open-center / vertical-shoot / pergola yield and cost trade-offs are invisible at commitment [assertion: Error: expect(locator).toBeVisible() failed] |
| Prune and Thin days are bounded to their windows with the wrap handled in one control;… | gap holds | gap: AP-01 - care dialogs carry no window state and the prune day is a free day number, not a wrap-aware bounded control; no expected load or factor change is shown before confirm, and an in-window thin at the 65% target cannot raise the factor [assertion: Error: expect(locator).toBeVisible() failed] |
| Prune, thin and harvest end in an in-dialog receipt with the posted stamp and factor; a… | gap holds | gap: the receipt stage renders money lines and a code only - no posted prune/thin stamp or factor - and a disabled Harvest states its reason only in a title attribute (OWNER_HOURS_EXCEEDED / NOT_BEARING are the engine refusals) [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the window ribbon is readable with no horizontal overflow, and axe is clean… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A refused or liened fruit lot cannot be sold, and disposal posts once` fails before its gap marker: Error: POST /sessions/54fdfd2f-08f3-4c03-b935-8adf07864cde/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_c93ce457-686f-47a7-bf9f-ba8d82acdcda","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte….



### Notes

- `sell_perennial_fruit` is called with `lotId`, which the tool rejects as an unknown argument (`TURN_INVALID`), so the refused/liened-lot test never reaches its assertions.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A block ledger: acres, training system, age, crop load against 65%, prune and thin stamps, up to four yield records, structure resale, cash, NAV.
- Named failure paths: no dormant prune, no summer thin, load past 65%, bloom frost, an unpicked bearing year, a liened or relabelled lot, a block removed too early.
- Visible first change: the stamp, the load, a yield record, the fruit lot, structure condition, a ledger line - a notice alone is not a change.
- Accrual made legible: the x0.85 unpruned penalty, the overload term, the 0.18 biennial swing, the age term, all inside the 0.6-1.2 clamp.
- Outward reach: NAV structure, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, the lien holder, the next crop on the field.
- Carryover: care stamps, history capped at four, age, resale, an unharvested year.
- Early warning: overdue prune or thin with block id, expected window, next open day, a severity step after 30 late days, the enabling tool.
- Honest repair: prune, thin, harvest, sell, repair or remove once, bounded, never a free reset to full grade.
- The gate: refused grades refused, liens block sales, disposal costs money; each line posted once.
- Establish controls: training systems as named options with effects, acres bounded and defaulted, the horizon note shown before the cost is confirmed.
- Prune and thin bounded to their windows with the wrap in one control and the expected load or harvest factor visible before confirm.
- In-dialog receipts after prune, thin and harvest with the posted stamp and factor.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Block card: bearing, age, load vs target, prune/thin stamps | partial | partial | no | `blockPlan` `perennial-plan.ts:182-398`; projection `observe-alerts.ts:3912-3938`; card `perennial-desk.tsx:532-646` |
| Wrap prune window and thin window on a timeline | yes | partial | no | `windowAlerts` `perennial-plan.ts:458-511`; `WorkWindowStrip` `perennial-desk.tsx:482-489` |
| Training-system comparison at establishment | no | partial | no | Only `get_perennial_profiles` `perennial-blocks.ts:554-611`; the establish form has a free-text field (no curated options in `action-fields.ts`) |
| Horizon note before the cost | partial | partial | no | Only the disabled Harvest title `perennial-desk.tsx:633-639`; `get_perennial_status` warning `perennial-blocks.ts:684-700` |
| Biennial strip from yield history | no | partial | no | `yieldHistory` is engine state (`perennial-blocks.ts:665-700`) but is not projected; the desk's "Vintage timeline" reads unrelated records `perennial-plan.ts:400-426` |
| Crop-load meter with direction | partial | partial | no | Text line plus an over-target warning `perennial-plan.ts:258-295`; no meter |
| Chill hours against 900 | partial | partial | no | `blockPlan` reads chill fields `perennial-plan.ts:215-256`, but the field projection carries none (`observe-alerts.ts:3912-3938`) |
| Fruit lot with lien state | partial | partial | no | Lots `perennial-desk.tsx:496-530` show grade, pounds, value only; liens live in Finance/Integrity `finance-desk.tsx:1740-1800` |
| Structure resale / NAV | no | partial | no | No structure panel; `get_perennial_status` computes salvage `perennial-blocks.ts:636-660` |
| Prune / thin / harvest actions | partial | yes | partial | Buttons `perennial-desk.tsx:552-586,630-640`; tools `perennial-blocks.ts:136-424`; trace shows the call `decision-trace-panel.tsx:1-60` |
| Owner hours before a care action | partial | partial | no | Owner's day card `people-desk.tsx:705-790`; the block buttons do not show hours left |
| Overdue severity past 30 late days | partial | no | no | Engine sets severity high `perennial-blocks.ts:1694-1698`; the desk badge has no severity step `perennial-desk.tsx:463-473` |
| Receipt with stamp and factor | partial | partial | partial | `ReceiptStage` money lines and code only `action-dialog.tsx:883-975` |
| Refusal / lien gate named on the lot | no | partial | partial | Engine returns `SALE_REQUIRES_LIEN_RELEASE` `perennial-blocks.ts:1180-1195`; explained `language.ts` lien lines |

## Gaps

- Training systems are a blind text field. `establish_perennial_block` requires `trainingSystem` (`perennial-blocks.ts:141-235`), but `action-fields.ts` has no curated options for it, so the open-center / vertical-shoot / pergola trade-offs (`perennial-blocks.ts:243-254`) are invisible at the moment of commitment; only the read-only `get_perennial_profiles` repeats them later.
- The horizon note arrives after the decision. The only statement that the run may end before the first harvest is the disabled Harvest tooltip (`perennial-desk.tsx:633-639`); `PERENNIAL_RUN_HORIZON_YEARS` and the payback warning (`perennial-blocks.ts:684-700`) are not on the establish step.
- The biennial strip has no data. `yieldHistory` lives in the block (`perennial-blocks.ts:665-700`) and is spread into `get_perennial_status`, but `perennialBlockView` does not publish it (`perennial-blocks.ts:1528-1606`), and the records walker never turns history entries into records (`records.ts:246-306`). The desk's "Vintage timeline" (`perennial-desk.tsx:400-448`) is therefore empty for a normal block, and the 0.18 swing reads as bad luck.
- The block hub's Harvest button resolves to the first `/harvest/` action, which is the annual `harvest_field`, not `harvest_perennial_block` (`perennial-desk.tsx:552-560`) - the wrong dialog for a block field.
- Structure resale is absent from the desk, and there is no Remove button on the block card: removal, repair and the resale basis exist only in the tool index.
- The fruit-lot card shows no lien state and has no Sell button; a liened lot's refusal is only discoverable after opening `sell_perennial_fruit`.
- Crop load is a text line with a warning, not a meter; the direction of the overload term is never shown as a bar or an arrow.
- Chill hours against the profile's 900 (`perennial-blocks.ts:118-127`) never render because the field projection omits chill fields, so a cold shortfall is invisible unless a raw record happens to carry it.
- Care dialogs carry no window state, owner hours left or expected factor change; the prune day is a free day number, not a wrap-aware control.
- The receivable/NAV line and the per-line ledger postings (`perennial-blocks.ts:1244-1270`) are findable only in the Finance desk, never beside the block.
- Frost injury and disease pressure are projected (`perennialBlockView` `standHealthPct`, `diseasePressurePct`) but not displayed anywhere in the desk.

## Proposed UX

- **Entry:** Perennials desk -> Apple block card -> block sheet. The card keeps its bearing line and adds `load 72% of 65%` with a small meter, `prune due` or `pruned`, `thin due in 12 d`, and the first bearing year.
- **Block pennant:** "Juvenile - harvest in N years" or "Bearing", chill `540 of 900 h`, structure condition and resale labelled `NAV - not cash`.
- **Establish dialog:** training systems as three named cards (`open center 1.00x yield / 1.00x cost`, `vertical shoot 1.08x / 1.05x`, `pergola 1.15x / 1.18x`) with the per-acre establishment cost updating beside them, acres defaulted from the field, and the horizon note above the confirm: "This block first bears in year 4; the scored year is one crop year - it may not pay back."
- **Window ribbon:** one wrap-aware ribbon for prune day 350-70 and thin day 100-160 with a today marker, next open day, and a late band that turns amber after 30 days late.
- **Biennial strip:** the last four yield records as bars against the running mean, an empty slot that reads "no harvest yet - juvenile" (never a zero bar), and the 0.18 penalty sentence only in the year it applies.
- **Prune / thin sheets:** bounded day inside the window, owner hours `2 h - 3 h left today`, the expected load or harvest-factor change, per-acre cost, and a receipt that stays: "pruned day 12 - factor 0.92 -> 1.00".
- **Fruit lot drawer:** grade, pounds, book value, lien chip with the holder, buyer reply, Sell and Dispose.
- **Structure panel:** condition, resale basis, "remove releases $X as cash", with the Remove confirmation.
- **Empty state:** "No apple block yet. Establish an orchard; apples bear from year four." with the Establish action.
- **Primary flow:** establish with a comparison and a horizon note -> prune in the ribbon -> thin toward 65% -> wait -> harvest -> lot -> sell or dispose.

## Data and server needs

- Project the block's `yieldHistory` (bounded to four), `trainingSystem`, `cropLoadPct`, `chillHours`, structure resale and frost/disease pressure into the field view (`observe-alerts.ts:3912-3938` already carries a subset; `perennialBlockView` `perennial-blocks.ts:1528-1606` has more).
- Publish the care windows and next open day per block in `TurnContext`, or keep the existing alert rows and add the severity field.
- Add `trainingSystem` options to the establish form through `action-fields.ts`, sourced from `TRAINING_SYSTEMS` rather than a frontend constant.
- Surface `PERENNIAL_OWNER_HOURS` (`perennial-blocks.ts:40-42`) beside each care action and the remaining owner-hour budget from the People desk slice.
- Project the fruit lot's lien state from `lienSaleGuard` inputs (`perennial-blocks.ts:1180-1195`) so the drawer can name the holder.
- Keep growth, biennial, age and quality factors, care windows and buyer grades engine truth; the UI never recomputes NAV.

## Accessibility

- Keyboard path: field list -> apple card -> care action -> confirm; Escape closes each dialog and focus returns to the block card.
- The wrap-around prune window is drawn as one ribbon and announced as "open day 350 through day 70".
- Crop load is a percent with the 65% target in text; pounds, dollars and hours are tabular.
- Overdue and juvenile states carry an icon plus words, never colour alone.
- Reduced motion: the biennial strip jumps to final bars; no flashing on a frost warning.
- At 360 px the ribbon collapses to a text range plus today marker with no horizontal overflow; stamp, load meter and Remove stay 44 px targets, and axe is clean in the establish dialog.

## Player mental model and learnability

- **Prerequisites:** fruit trees take years to bear; pruning and thinning shape future fruit; a block is an asset with resale value.
- **Likely misconception:** "an orchard should fruit every year at the same level." The biennial strip shows the 0.18 swing and why a heavy year predicts a lighter one.
- **First success:** the first dormant prune inside the wrap window, with load settled at 65%.
- **Teaching order:** establish -> window ribbon -> prune -> thin -> load -> biennial swing -> bearing year -> lot -> lien -> removal.
- **Safe practice:** practice block; the horizon note is always visible and removal is previewed.

## Usability risks

- **The wrap-around prune window is missed** - prevention: the ribbon shows both ends and the next open day; recovery: a late prune with the penalty named.
- **A load above 65% reads as more fruit** - prevention: the meter shows the overload direction; recovery: thinning brings it down with the grade effect shown.
- **The biennial swing reads as bad luck** - prevention: the strip names last year's crop as the input; recovery: thin and care show next year's factor.
- **Structure resale is read as cash** - prevention: it is labelled NAV, not cash; recovery: the removal ticket shows the resale basis.
- **A care action is disabled with an invisible reason** - prevention: Prune and Thin keep their place with "needs 2 owner hours - 1 left" or "opens day 350" under them; recovery: the message names the next open day or the cap.
- **Trust risk: the harvest estimate is dressed as settled** - prevention: the pre-harvest grade and pounds are marked "(estimate)" until the lot exists; recovery: the lot drawer shows the settled grade and pounds.

## Emotional experience and pacing

- **Before:** long-horizon hope, with the wait made explicit.
- **During:** rhythmic seasonal care - the quiet craft of the prune and the thin.
- **After:** quiet pride in a well-kept block; a small ache after a missed window.
- **Peak and ending:** the first bearing harvest is the peak; removing or selling the block is the ending. Remove the feeling that the wait was wasted.

## Juice and feedback moments

- **First prune in the wrap window** (level 1): the ribbon marker slides and the stamp lands; reduced motion: static stamp; sound: none.
- **Biennial swing warning** (level 2): the strip shows last year's heavy crop predicting a lighter one; reduced motion: static strip; sound: one low note, opt-in.
- **First bearing harvest** (level 3): the fruit lot drawer opens with its grade and the history gains a record; reduced motion: static drawer; sound: a warm low chime, opt-in.
- **Block removed** (level 2): the structure releases to NAV at its resale basis; reduced motion: static ticket; sound: quiet, no fanfare.

## Open questions

- Should a juvenile block be removable, or is that a trap worth preventing?
- Should the biennial penalty be visible before harvest, or only in the record afterward?
- How many years should a player keep a block before keeping it feels like a mistake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four-year bearing wait and the run horizon are stated before establishment.
- [ ] The wrap-around prune window is usable by keyboard and readable in words.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] The biennial swing is explained rather than appearing as random loss.
- [ ] A refused or liened fruit lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield history, structure condition and resale survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `establish_perennial_block` and lot ids stay in a title or drawer.
- [ ] Establish shows training systems as named options with their effects, acres bounded and defaulted, and the horizon note before the cost is confirmed.
- [ ] Prune and Thin days are bounded to their windows with the wrap handled in one control; the expected load or factor change is visible before confirm.
- [ ] Prune, thin and harvest end in an in-dialog receipt with the posted stamp and factor; a disabled action states its reason in text.
- [ ] At 360 px the window ribbon is readable with no horizontal overflow, and axe is clean with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial strength, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, lien rules and structure salvage are engine truth; the UI never recomputes NAV.
