# Cherry orchard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/21-cherry-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennial desk already shows a cherry block's age, bearing countdown, crop load against the 68% engine target, chill hours, resale value and wrap-aware prune/thin windows, but the five-year horizon is only stated after establishment (and with wrong copy), and there is no structure panel, yield-slot history, lien chip or in-dialog care receipt.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/21-cherry-orchard.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 178 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The five-year bearing horizon and no in-run sale path are stated before establishment | gap holds | gap: no horizon card exists in the establish flow; the only horizon copy is a post-hoc disabled Harvest title that hard-codes "year 4" although cherry bears at year 5 [assertion: Error: expect(locator).toBeVisible() failed] |
| Harvest before age 5 is rejected as not bearing, with the bearing year named | gap holds | gap: the not-bearing reason lives in a title attribute on a disabled button and the copy says "year 4 or later", so neither keyboard nor touch players see the bearing year named; the engine refuses with NOT_BEARING [assertion: Error: expect(locator).toBeVisible() failed] |
| The wrap-around prune window is reachable and readable | gap holds | gap: the window strip is a static role="img" bar (work-window-strip.tsx:42-68) that is not focusable or arrow-steppable, and the prune/thin dialogs do not restate the window or next open day [assertion: Error: expect(locator).toHaveAttribute(expected) failed] |
| A refused or liened lot cannot be sold, and disposal posts once | UNEXPECTED FAIL | Error: POST /sessions/2b1654ef-0674-4bb2-8a1c-f8bd5d2510db/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_abcbc457-455d-42fc-a288-00d7a05e8feb","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte… (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-21-cher-688b4-ld-and-disposal-posts-once-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-21-cher-688b4-ld-and-disposal-posts-once-/error-context.md) |
| Stamps, yield history and structure value survive the year boundary | gap holds | gap: the vintage table is not the four yield slots and advisory/skipped records are not marked, and no structure value is carried across the year boundary on the desk - gate 5 confirms they persist in state [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface; block ids stay in a title | verified | passed end to end |
| Establish states the five-year horizon and no in-run sale path before the cost is… | gap holds | gap: the establish dialog carries no horizon or no-sale-path note, and there is no bounded acre field defaulted from the field [assertion: Error: expect(locator).toBeVisible() failed] |
| Harvest before age 5 is disabled with "juvenile - first crop year 5" in text; a test… | gap holds | gap: the disabled Harvest reason is a title attribute on a disabled button (perennial-desk.tsx:566-586), invisible to keyboard and touch, and the copy says "first fruit in year 4 or later" instead of cherry's year 5 [assertion: Error: expect(locator).toBeVisible() failed] |
| Prune and Thin are bounded to their wrap-aware windows; each care action ends in an… | gap holds | gap: CH-01 - prune/thin days are raw numbers with no window bounds, an in-window thin at the 68% target cannot raise the factor, and the generic wizard receipt shows a code and money lines only - no posted prune/thin stamp [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px there is no horizontal overflow and axe is clean of serious or critical… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A refused or liened lot cannot be sold, and disposal posts once` fails before its gap marker: Error: POST /sessions/2b1654ef-0674-4bb2-8a1c-f8bd5d2510db/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_abcbc457-455d-42fc-a288-00d7a05e8feb","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte….



### Notes

- `sell_perennial_fruit` is called with `lotId`, which the tool rejects as an unknown argument (`TURN_INVALID`), so the refused/liened-lot test never reaches its assertions - the same call fails on the apple, grape, peach and strawberry specs.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A cherry card showing acres, training system, age, load against 68%, prune and thin stamps, four yield slots, structure resale, chill hours toward 1000, a lien chip and the next window.
- A horizon card at establishment: "First harvest in year 5. This run ends sooner. Payback is beyond the horizon; there is no in-run sale path", acknowledged before the confirm button enables.
- A wrap-aware season dial for prune 355-65 and thin 105-165 as one focusable control with today's marker and the next open day.
- Prune, thin, harvest, sell, dispose and remove dialogs with per-acre cost, owner hours, expected load or structure effect, and an in-dialog receipt (stamp, structure change, journal line, "Do another").
- Harvest disabled until age 5 with "juvenile - first crop year 5" written in text beside the current age, then a bearing-year harvest into a fruit lot.
- Sell fruit through named buyers; a refused or liened lot cannot be sold; disposal posts exactly once.
- Warnings that stay visible: late prune, thin closing, load over 68%, bloom frost, not bearing, lien, likely refusal.
- A structure panel with condition, resale basis and what removal would release, plus a remove confirmation that never implies establishment cost comes back.
- A cherry-specific empty state and a block id kept in a title rather than a label.
- Units everywhere (acres, %, chill hours, dollars, owner hours), icon-plus-words for overdue and not-bearing, reduced motion on the structure chart, and a 360 px layout with 44 px care targets and an axe-clean establish dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Block card: age, bearing, load vs engine target, chill, resale | yes | partial | partial | `perennial-desk.tsx:532-646`; `perennial-plan.ts:182-398` |
| Horizon truth before establishment | no | no | no | `action-dialog.tsx:542-576`; `action-summary.ts:452-488`; wrong post-hoc copy `perennial-desk.tsx:638` |
| Wrap-aware prune/thin window | partial | partial | no | `perennial-plan.ts:457-511`; `work-window.ts:57-117`; non-operable strip `work-window-strip.tsx:42-68` |
| Four yield slots, advisory marked | no | no | no | `perennial-plan.ts:400-426` shows the last five vintages, no advisory flag |
| Structure condition/resale/removal release | partial | partial | no | `perennial-plan.ts:297-304` (NAV only); `perennial-blocks.ts:1331-1465` salvage |
| Harvest gate text | partial | partial | partial | `perennial-desk.tsx:633-639`; `perennial-blocks.ts:986-993` |
| Care/sale receipts | partial | partial | no | generic wizard receipt `action-dialog.tsx:883-981` |
| Fruit lot: grade, value, lien, buyer, refusal | partial | partial | no | `perennial-desk.tsx:496-530` shows id/product/quantity/value/grade only |
| Frost / late-window warnings | partial | partial | no | `perennial-desk.tsx:233-235,262`; `perennial-plan.ts:347-395` |
| Cherry-specific empty state | no | n/a | n/a | generic copy `perennial-desk.tsx:533-537` |
| Units, tabular numbers, 360 px, 44 px | partial | partial | partial | `perennial-desk.tsx:327-336`; care buttons are `size="sm"` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The disabled Harvest reason is a `title` attribute on a disabled button (`perennial-desk.tsx:566-586`), so keyboard and touch players never see it; disabled buttons are also removed from tab order.
- That reason hard-codes "first fruit in year 4 or later" (`perennial-desk.tsx:638`) although cherry bears at year 5 (`perennial-blocks.ts:163-178`) and strawberry at year 1 (`perennial-blocks.ts:184-199`) - the copy teaches the wrong fact on both blocks.
- Prune, Thin and Harvest are found by the first global `/prune|thin|harvest/` match (`perennial-desk.tsx:552-560`), not by tool name, so the block button can open an annual field tool.
- There is no horizon card and no acknowledgment in the establish flow; `establish_perennial_block` is a generic target plus training-system form (`action-dialog.tsx:542-576`), and the "deal" section has no perennial branch (`action-summary.ts:452-488`).
- The block plan says "Not bearing (N yr to bearing)" (`perennial-plan.ts:313-322`) but never compares that to the one-year run horizon (`perennial-blocks.ts:107-111`), and there is no "harvest in N years" phrase.
- The window strip is a static `role="img"` bar (`work-window-strip.tsx:42-68`); it is not focusable, not arrow-steppable, and the prune/thin dialogs do not restate the window or next open day.
- Yield history is a five-row vintage table (`perennial-plan.ts:400-426`) rather than four slots, and advisory or skipped records are not marked even though the engine keeps them separate (`perennial-blocks.ts:1501-1509`).
- No structure condition, resale basis or removal preview appears anywhere; `remove_perennial_block` is not classified irreversible (`action-catalog.ts:2475-2495`) even though it releases the NAV structure at salvage (`perennial-blocks.ts:1331-1465`).
- Fruit lots show no lien, buyer reply, refusal code, provisional tag or dispose action; only a raw id, product, quantity, value and grade (`perennial-desk.tsx:496-530`).
- The record page is a generic field dump capped at 14 fields and 12 links (`sessions/records.ts:14,223-224`), so a block with crop, acres, age, chill, load, target, NAV, bearing, prune, thin and windows loses exactly the rows the cherry card needs.
- The empty state names "orchard, vineyard or strawberry stand" but not the long-horizon cherry decision (`perennial-desk.tsx:533-537`).

## Proposed UX

- **Cherry card header:** "Cherry orchard · PERENNIAL-F-03" with chips `3 yr`, `First crop year 5 · in 2 yr`, `Load 61% of 68%`, `Chill 780 of 1000 h`, `Structure NAV $24,000 · condition 82%`, `Lien` (destructive outline, icon plus word). Block id stays in the header title.
- **Horizon card in the establish dialog:** for any block whose `bearsWithinHorizon` is false, a bordered card above the confirm: "This run ends in N days. A cherry block first bears in year 5, after this run. Payback is beyond the horizon and there is no in-run sale path. What you keep is a structure worth its resale value." An explicit "I understand" checkbox gates the confirm, as the irreversible acknowledgment already does (`action-dialog.tsx:732-746`).
- **Establish deal lines:** acres from the field, training system with its yield and cost factors, per-acre establishment cost times acres, owner hours, the structure that will be created, and the first bearing year - all beside the button, not in a post-purchase notice.
- **Season dial:** replace the static strip with a labelled "Care year" control: two rows (Prune, Thin), each a wrap-split band with today marker and "opens day 355 · closes day 65 · next open in N days". Arrow keys step the window, Home/End jump to its ends, Enter opens the matching care dialog with the block prefilled.
- **Yield slots:** exactly four rows from the block's yield history: Year, Factor, "advisory - excluded" or "skipped - no harvest", and "unharvested" for a bearing year with no record. Below: "The biennial dip uses real harvests only."
- **Structure panel:** condition, resale basis, "removing this block releases about $X at salvage", "a pledged structure is refused until the lien is released", and a Remove button that opens a preview dialog with the salvage line and a once-only confirmation.
- **Prune dialog:** window state (open/closing/late with the ×0.85 consequence named), per-acre cost, owner hours left, current prune stamp, expected factor change; receipt keeps the stamp, new load, journal line and "Do another".
- **Thin dialog:** load bar with the 68% target and an overload direction ("above target - fruit size suffers"), a bounded percent input, per-acre cost and the expected factor change; receipt shows old to new load.
- **Harvest:** disabled inline with "Juvenile - first crop year 5 (age 3)"; in a bearing year the receipt shows pounds, grade and the lot id in a title, and links to the lot.
- **Fruit lot card:** grade, pounds, book value, lien, buyer reply, and two verbs - "Sell fruit" and "Dispose" - each with an in-dialog ticket; a refusal keeps the lot selected and names disposal.
- **Warnings rail:** one amber/red list above the actions for frost, late prune, thin closing, overload and lien, each with the effect in words.
- **Empty state:** "No cherry block yet. Cherries first bear in year 5; establish one only for the long term or to hold its structure value."

## Data and server needs

- The block projection must carry what `perennialBlockView` already computes (`perennial-blocks.ts:1528-1605`): age years, years to bearing, crop load, target load, stand health, disease pressure, last prune/thin year, next tool, next harvest year, horizon years and `bearsWithinHorizon`; today only a subset reaches `TurnContext.fields[].perennialBlock` through `blockChoices` (`perennial-plan.ts:126-179`).
- Publish spendable structure condition and resale basis on the `PERENNIAL-<fieldId>` structure record (`perennial-blocks.ts:274-279`), plus any lien/pledge id so the chip is a fact, not a guess.
- Publish the four yield-history entries with `advisory` and `skipped` flags (`perennial-blocks.ts:1501-1509`; cap `MAX_BLOCK_YIELD_HISTORY = 4` at line 262).
- Publish prune/thin window start/end and next open day per block in the observation, not only in a tool result (`careWindowData`, `tools/registry/perennial-blocks.ts:120-134`).
- Fruit-lot projection needs `provisional`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`, lien id and buyer reply (`perennial-blocks.ts:1078-1085`); the record projection's 14-field cap (`sessions/records.ts:223`) will otherwise truncate them.
- A `NOT_BEARING` entry in the plain-language code table with the bearing year interpolated (`language.ts:3-371`) so a rejection never reads as "Not bearing."
- `remove_perennial_block` should be classified irreversible, or given its own preview risk, in `action-catalog.ts:2475-2495`.

## Accessibility

- Keyboard path: farm map field -> Perennial desk -> block row -> care button -> dialog -> receipt -> focus back to the block row; today the disabled Harvest button is skipped entirely.
- The season dial must be one focusable control with Left/Right stepping, Home/End, an accessible name that includes the window and days-left text, and Escape returning focus to the block card.
- Load, chill hours, dollars, acres and owner hours stay tabular with units; frost and overdue states use icon plus words, never the red badge alone.
- Reduced motion for any structure chart or load-bar transition; no flashing on bloom-frost warning.
- At 360 px the block hub, structure panel and horizon card stack in one column; care buttons need a 44 px target (current `size="sm"` buttons are smaller); the establish dialog must be axe-clean with the horizon card open.

## Player mental model and learnability

- **Prerequisites:** perennials are multi-year assets, structure value is real NAV, and this run has a one-year horizon (`perennial-blocks.ts:107-111`).
- **Likely misconception:** "Good care will make it fruit this year." The horizon card and the "first crop year 5" chip must answer this before the first prune, not after.
- **First success:** the first prune inside the wrap window, with the overdue chip clearing and the factor stamp updating.
- **Teaching order:** establish with horizon truth -> prune -> thin -> load -> structure value -> removal or long-run bearing.
- **Safe practice:** a practice session block; the removal preview and the horizon card are read-only until confirmed.

## Usability risks

- **The player invests before learning the block cannot bear** - prevention: horizon card plus acknowledgment before confirm; recovery: the structure panel shows what is still owned.
- **The wrap prune window is missed** - prevention: dial shows both ends and the next open day; recovery: a late prune dialog that names the ×0.85 penalty (`perennial-blocks.ts:1487`).
- **Load is read as a quality score** - prevention: "target 68% - above target costs fruit size, below is not better"; recovery: the thin preview moves the bar toward target.
- **Trust risk: Harvest opens the wrong tool or the "year 4" copy contradicts cherry** - prevention: bind by `harvest_perennial_block` and interpolate the crop's own bearing age; recovery: the receipt names the block and lot.

## Emotional experience and pacing

- **Before:** a deliberate, almost romantic commitment to a long horizon.
- **During:** calm stewardship - pruning and thinning for a future the run may not see.
- **After:** quiet satisfaction in a well-kept structure, with a small pang at the horizon.
- **Peak and ending:** the first in-window prune is a small peak; selling the fruit in a long run or removing the block is the ending. Remove the feeling of being tricked by the wait.

## Juice and feedback moments

- **Block established** (level 2): the rows appear and the horizon card settles beside the structure value; reduced motion: static card; sound: a soft planting thud, opt-in.
- **Prune in the wrap window** (level 1): the overdue chip clears and the stamp updates; reduced motion: static stamp; sound: none.
- **Thin completes** (level 1): the load bar settles toward 68%; reduced motion: final bar; sound: none.
- **Structure value milestone** (level 3, rare): the NAV panel marks a new tier; reduced motion: static tier; sound: one warm low chime, opt-in.

## Open questions

- Should a cherry block be offered at all in a standard-length run, or only in a long-horizon mode?
- How can juvenile care be satisfying without a harvest to anchor it - is structure value enough?
- Does the horizon card work better at establishment or at the moment the player first opens the Perennial desk?
- Should removal be reversible within the same day so a misclick does not destroy NAV?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The five-year bearing horizon and the no in-run sale path are stated and acknowledged before establishment.
- [ ] Harvest before age 5 is disabled with "juvenile - first crop year 5" in text beside the current age; a test names that reason.
- [ ] Prune and thin windows, including the wrap, are readable and operable from the keyboard.
- [ ] Each care action ends in an in-dialog receipt with the posted stamp and the factor change.
- [ ] The structure panel shows resale basis and the salvage a removal would release; remove is previewed and confirmed.
- [ ] A refused or liened lot cannot be sold and disposal posts once.
- [ ] Stamps, four yield slots and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; block and lot ids stay in a title.
- [ ] Load, chill hours, dollars and owner hours carry units and tabular figures.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration (`perennial-blocks.ts:1469-1518`); the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth (`tools/registry/perennial-blocks.ts:120-134,220-235`).
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV (`perennial-blocks.ts:1331-1465`).
