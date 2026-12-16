# Peach orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/20-peach-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk shows peach blocks with bearing state, crop load against the engine target, the wrap prune window, frost warnings, fruit lots and prune/thin/harvest shortcuts, but the early thin window is not distinguished from the others, the thin dialog has no 60% target or load preview, the four-slot yield history is not projected, and the no-cold-chain fact is never stated on the lot card.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/20-peach-orchard.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The three-year bearing wait and run horizon are stated before establishment | gap holds | gap: the establish step carries no three-year bearing wait and no run-horizon note; the horizon is only a tooltip on a disabled Harvest button after a block exists, while the engine discloses bearsWithinHorizon: false for a 365-day run [assertion: Error: expect(locator).toBeVisible() failed] |
| The early thin window is flagged and reachable before it closes | gap holds | gap: windowAlerts sorts every prune, thin and harvest row by days left, so peach day 90-150 looks like every other alert - nothing marks it as the earliest orchard window or counts it down separately [assertion: Error: expect(locator).toBeVisible() failed] |
| A skipped prune or an overload visibly lowers the harvest factor | gap holds | gap: crop load is a text line with an over-target warning, not a meter, and no harvest-factor change from a skipped prune or an overload is shown - the engine applies x0.85 for a missed prune and an overload penalty inside the 0.6-1.2 clamp [assertion: Error: expect(locator).toBeVisible() failed] |
| A refused or liened lot cannot be sold, and disposal posts once | UNEXPECTED FAIL | Error: POST /sessions/625ce462-d011-4fe1-addc-a28f144e77b0/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_3f97a0d0-736f-4adc-9a1d-ecd0dab19251","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte… (artifact: ux_playwright/.campaign/artifacts/chunk-007/consequences-crops-20-peac-cfbd8-ld-and-disposal-posts-once-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-007/consequences-crops-20-peac-cfbd8-ld-and-disposal-posts-once-/error-context.md) |
| Stamps, yield history and structure value survive the year boundary | gap holds | gap: yieldHistory is not projected and no structure panel shows condition or resale, so stamps, the four yield slots and structure value have no year-boundary surface on the desk - gate 5 confirms they persist in state [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface; block and lot ids stay in a… | verified | passed end to end |
| Thin is bounded to the early window with a previewed load change; load, chill hours,… | gap holds | gap: PE-01 - the thin form offers a bare cropLoadPct number with no 60% target, no bounds and no resulting-load line, and chill hours toward 800 never render because the field projection omits them [assertion: Error: expect(locator).toBeVisible() failed] |
| Each care action ends in an in-dialog receipt with the posted stamp; a disabled action… | gap holds | gap: the receipt stage renders a code and money lines only - no posted prune/thin stamp or load change - and a disabled care action states its reason only in a title attribute [assertion: Error: expect(locator).toBeVisible() failed] |
| The pre-harvest grade is marked as an estimate until the lot settles, and a missing… | gap holds | gap: no pre-harvest grade is shown at all, so it cannot be labelled an estimate - the lot simply appears after harvest [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px there is no horizontal overflow and axe is clean of serious or critical… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A refused or liened lot cannot be sold, and disposal posts once` fails before its gap marker: Error: POST /sessions/625ce462-d011-4fe1-addc-a28f144e77b0/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_3f97a0d0-736f-4adc-9a1d-ecd0dab19251","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte….



### Notes

- `sell_perennial_fruit` is called with `lotId`, which the tool rejects as an unknown argument (`TURN_INVALID`), so the refused/liened-lot test never reaches its assertions.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A peach card: age, "juvenile - first crop in N years" or bearing, load against 60%, chill hours toward 800, structure condition, lien chip.
- An early-window banner marking thin day 90-150 as the earliest on the farm, with its own countdown.
- A prune dial for 350-60 wrapping the year, with next open day.
- Four yield slots, advisory entries excluded and marked.
- A fruit lot card: grade, pounds, book value, lien, buyer reply - and a statement that no cold-chain storage exists, so no cooler control is offered.
- A horizon note at establishment when no sale fits the run.
- Warnings: prune late, thin window closing early, load over 60%, bloom frost, `NOT_BEARING`, lien, likely refusal.
- Honesty: the juvenile wait, x0.85, the biennial dip, a refused lot, no cold chain - never hidden.
- Receipts in the dialog for each care action with the posted stamp, the load change and the journal line.
- A deal before commitment: owner hours left, per-acre cost and expected load or grade effect beside confirm; the pre-thin grade marked an estimate until harvest settles it.
- Empty state: "No peach block yet. Establish an orchard; peaches crop from year three."

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peach card: age, bearing, load vs 60%, chill vs 800, structure, lien | partial | partial | no | `blockPlan` `perennial-plan.ts:182-398`; projection `observe-alerts.ts:3912-3938` has no chill, structure or lien |
| Early thin banner with its own countdown | partial | no | no | The thin window is one row in the shared list `perennial-desk.tsx:450-494`; no earliest-of-farm banner |
| Prune dial 350-60 with next open day | yes | partial | no | `windowAlerts` `perennial-plan.ts:458-511`; `WorkWindowStrip` `perennial-desk.tsx:482-489` |
| Four yield slots with advisory marked | no | partial | no | `yieldHistory` is engine state (`perennial-blocks.ts:665-700`) but not projected; "Vintage timeline" reads unrelated records `perennial-plan.ts:400-426` |
| Fruit lot card with lien and no-cooler statement | partial | partial | no | Lots `perennial-desk.tsx:496-530` show grade, pounds, value; liens in Finance `finance-desk.tsx:1740-1800`; no cold-chain sentence |
| Bloom frost card | partial | partial | no | Frost warning text `perennial-plan.ts:347-375`; bloom windows in the phenology strip `perennial-desk.tsx:648-671` |
| Thin with 60% target and load preview | partial | partial | no | Thin button `perennial-desk.tsx:558-586`; `cropLoadPct` is a free number with no target or bounds (`perennial-blocks.ts:290-320`) |
| Prune / harvest actions | partial | yes | partial | Buttons `perennial-desk.tsx:552-586,630-640`; tools `perennial-blocks.ts:136-424` |
| Horizon note before establishment | partial | partial | no | Only the disabled Harvest title `perennial-desk.tsx:633-639`; `get_perennial_status` warning `perennial-blocks.ts:684-700` |
| Overdue severity after 30 late days | partial | no | no | Engine severity `perennial-blocks.ts:1694-1710`; no severity step on the badge `perennial-desk.tsx:463-473` |
| Care receipt with stamp and load change | partial | partial | partial | `ReceiptStage` code and money lines `action-dialog.tsx:883-975` |
| Owner hours beside the action | partial | partial | no | `people-desk.tsx:705-790`; not on the block buttons |

## Gaps

- The early thin is not marked as early. `windowAlerts` sorts every prune, thin and harvest window by days left (`perennial-plan.ts:458-511`), so peach's day 90-150 window looks like every other alert; nothing on the desk says this is the earliest orchard window and nothing counts it down separately.
- Thin has no target and no preview. The guided thin form offers a bare `cropLoadPct` number (`perennial-blocks.ts:290-320`) with no 60% target, no range and no resulting-load line; the block's `targetCropLoadPct` is shown on the card but not in the dialog.
- Yield history is not projected (`observe-alerts.ts:3912-3938`), and the records walker does not turn history entries into records (`records.ts:246-306`), so the four slots and the 0.12 biennial correction have no surface.
- The fruit lot card (`perennial-desk.tsx:496-530`) shows no lien state and no Sell button, and it never says that peaches have no cold-chain storage. The player sees that no cooler is offered but cannot tell whether that is a design or an omission.
- Bloom frost is a warning sentence only (`perennial-plan.ts:373-375`); there is no bloom-stage card tying frost risk to the flowering window, and the phenology strip reads whatever bloom span a record happens to carry (`perennial-desk.tsx:648-671`).
- The block hub's Harvest button resolves to the first `/harvest/` action, the annual `harvest_field`, not `harvest_perennial_block` (`perennial-desk.tsx:552-560`).
- Chill hours toward 800 never render because the field projection carries no chill field (`perennial-plan.ts:215-256` reads one, `observe-alerts.ts:3912-3938` publishes none).
- Structure condition and resale are absent from the desk; removal, repair and the resale basis exist only in the tool index.
- The horizon note is a tooltip on a disabled button, not a line at establishment.
- The pre-harvest grade is not shown at all, so it cannot be labelled an estimate; the lot simply appears after harvest.
- Frost injury and disease pressure are projected but never displayed.

## Proposed UX

- **Entry:** Perennials desk -> Peach card -> block sheet. The card leads with the early-window banner since that is the crop's identity: `Thin window opens day 90 - 6 days` in amber, above the prune line.
- **Peach card:** age, `juvenile - first crop in 2 years` or `Bearing`, a load meter `48% of 60%` with "above target lowers the harvest factor", chill `610 of 800 h`, structure condition, lien chip.
- **Early-window banner:** its own row with a mini strip and the sentence "Peaches thin first on the farm; loaded trees give small fruit."
- **Prune dial:** 350-60 as one wrap ribbon with today marker and next open day.
- **Yield slots:** four rows; advisory entries greyed with "advisory - not in the biennial mean"; an empty slot says "no harvest yet - juvenile", never a zero.
- **Thin sheet:** day bounded to 90-150, a target slider defaulted to 60% with the resulting load previewed and the grade effect named, owner hours `2 h - 4 h left today`, cost per acre, and the pre-thin grade marked "(estimate)".
- **Fruit lot card:** grade, pounds, book value, lien chip with holder, buyer reply, Sell and Dispose, plus the plain line "No cold chain for peaches - no cooler is offered; sell promptly or dispose."
- **Horizon note:** a line above the establish confirm: "Peaches crop from year three; the scored year may end first."
- **Receipts:** after prune, thin or harvest, keep the posted stamp, the load change and the journal line, with "Do another".
- **Empty state:** "No peach block yet. Establish an orchard; peaches crop from year three."

## Data and server needs

- Project `yieldHistory` (bounded to four), `chillHours`, structure resale, stand health and lien state into the field block view (`perennial-blocks.ts:1528-1606` computes most; `observe-alerts.ts:3912-3938` publishes a subset).
- Publish the thin window with a kind and an "earliest" ordering key, or keep the alert rows and add the profile's window days so the desk can banner them.
- Add a `cropLoadPct` field with min/max and the block's target as its default in `action-fields.ts`, so the thin form is bounded.
- Add `trainingSystem` as a select if the peach establishment keeps that choice.
- Expose `PERENNIAL_OWNER_HOURS` (`perennial-blocks.ts:40-42`) and the remaining owner-hour budget beside each care action.
- Keep growth, biennial, age and quality factors, care windows and buyer grades engine truth; no peach cold chain exists to design around.

## Accessibility

- Keyboard path: field list -> peach card -> care action -> confirm; Escape closes with focus back on the card.
- The thin countdown is both a number and a phrase ("open day 90, closes day 150").
- Load, pounds, dollars and hours are tabular with units.
- Overdue and juvenile states are icon plus words.
- Reduced motion: the structure chart jumps to its final figure; no flashing on bloom frost.
- At 360 px the prune dial collapses to a text range with no horizontal overflow; Thin and Harvest keep 44 px targets, and axe is clean with the thin dialog open.

## Player mental model and learnability

- **Prerequisites:** thinning trades fruit count for size; young blocks do not bear; a lien can stop a sale.
- **Likely misconception:** "more peaches on the tree means more money." The card shows that load above 60% lowers the harvest factor.
- **First success:** thinning to target inside the early window and watching the load settle at 60%.
- **Teaching order:** establish -> prune -> early thin -> load -> bearing year -> harvest -> lot -> lien.
- **Safe practice:** practice block; care is previewed and the horizon note is visible.

## Usability risks

- **The early thin is missed because it looks like the others** - prevention: its own banner and countdown mark it as earliest; recovery: a late thin with the penalty named.
- **Load is read as yield** - prevention: "target 60%" plus the overload direction; recovery: the thin moves the meter and the grade estimate together.
- **The player expects a cooler for peaches** - prevention: the lot card states that no cold-chain storage exists; recovery: sell promptly or dispose.
- **A liened or refused lot is expected to pay** - prevention: the gate shows the lien and the buyer minimum; recovery: clear it or dispose once.
- **The thin is disabled with no reason** - prevention: the button says "window opens day 90" or "needs 2 owner hours" in text; recovery: the message offers the late-thin path with its penalty.
- **Trust risk: a missing yield record reads as a failed harvest** - prevention: an empty slot says "no harvest yet" for a juvenile year; recovery: the card names the first bearing year.

## Emotional experience and pacing

- **Before:** the warmth of a fruit orchard and a careful plan.
- **During:** hands-on, protective work in the thinning rows.
- **After:** satisfaction at a well-spaced crop; a wince at a missed window.
- **Peak and ending:** the first bearing harvest is the peak; the block sale or removal is the ending. Remove the feeling that the short window was unfair.

## Juice and feedback moments

- **Blossom opens** (level 2): the block blooms and frost risk appears; reduced motion: static bloom; sound: none.
- **Thin completes** (level 1): the load meter settles toward 60% and the overdue chip clears; reduced motion: final bar; sound: none.
- **First peach harvest** (level 3): the fruit lot opens with its grade and the thin-to-target decision is vindicated; reduced motion: static lot; sound: a warm low chime, opt-in.
- **Lot refused** (level 1): the gate names the grade and the dispose action; reduced motion: static card; sound: none.

## Open questions

- Should the lack of a peach cold chain be a stated gap or a designed constraint?
- How early should the thin warning start before day 90?
- Does 60% need a visual of fruit spacing to be intuitive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] The early thin window is flagged and reachable before it closes.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; block and lot ids stay in a title.
- [ ] Thin is bounded to the early window with a previewed load change; load, chill hours, pounds and dollars carry units.
- [ ] Each care action ends in an in-dialog receipt with the posted stamp; a disabled action states its reason in text and a test names it.
- [ ] The pre-harvest grade is marked an estimate until the lot settles, and a missing record is not shown as zero.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the thin dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, liens and structure salvage are engine truth; no peach cold chain exists to design around.
