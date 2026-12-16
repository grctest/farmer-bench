# Strawberry planting block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/22-strawberry-planting.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the first-year-bearing block, wrap-aware care windows, harvest into a `FRUIT-` lot and a single fruit-sale outlet already exist, but the provisional tag and the haircut that define this block are never shown in Guided Farm: the lot displays only the already-haircut book value, and the sale previews neither the haircut nor the unhaircut number.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/22-strawberry-planting.e2e.ts` · 11 expected · 3 unexpected · 0 flaky · 180 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The provisional status and haircut are disclosed before establishment and again at sale | gap holds | gap: no Guided Farm surface reads the provisional disclosure - the only "provisional" badges in the dashboard are pest-pressure ones; ST-05 notes the haircut is a flat 50% register tolerance, not a calibrated band [assertion: Error: expect(locator).toBeVisible() failed] |
| The unhaircut value is never presented as payable at any outlet | gap holds | gap: the unhaircut value is never shown at all, so neither its not-payable marking nor the refusal for demanding it has a UI counterpart - gate 8 confirms the sale pays lot.valueCents and only reports provisionalUnhaircutValueCents [assertion: Error: expect(locator).toBeVisible() failed] |
| The first-year bearing gate works and the lot carries its provisional tags | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/No fruit lots in the records\./) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-22-stra-41236-rries-its-provisional-tags-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-22-stra-41236-rries-its-provisional-tags-/error-context.md) |
| Prune and thin windows, including the wrap, are reachable and shown | gap holds | gap: the window strip is a static role="img" bar (work-window-strip.tsx:42-68) and the thin dialog shows neither the 90-150 window, the 75% target nor a load preview [assertion: Error: expect(locator).toHaveAttribute(expected) failed] |
| A refused or liened lot cannot be sold, and disposal posts once | UNEXPECTED FAIL | Error: POST /sessions/84d841dc-720a-45e1-8906-5b3a32f642ea/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_c0e40b66-2a6d-49c2-81fb-6a4b63070d89","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte… (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-22-stra-fe468-ld-and-disposal-posts-once-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-22-stra-fe468-ld-and-disposal-posts-once-/error-context.md) |
| Stamps, provisional tags and structure value survive the year boundary | gap holds | gap: the vintage table is not the four yield slots, no provisional tag is carried onto a lot, and no structure value is shown across the year boundary - gate 5 confirms the provisional constant id persists on lots [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface;… | verified | passed end to end |
| The haircut is applied in the sale preview and repeated on the in-dialog ticket; the… | gap holds | gap: sell_perennial_fruit is a specialist tool with no sale-gate summary - the deal section shows only the selected lot, with no haircut, net or unhaircut line, and the receipt prints cents as bare integers [assertion: Error: expect(locator).toBeVisible() failed] |
| Load, chill hours, pounds and dollars carry units; a missing haircut quote is stated,… | UNEXPECTED FAIL | Error: locator.evaluate: ReferenceError: UNIT is not defined (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-22-stra-609ed--not-shown-as-zero-or-full-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-crops-22-stra-609ed--not-shown-as-zero-or-full-/error-context.md) |
| A disabled Sell states its reason in text; a test names the reason and the release… | gap holds | gap: a disabled sale states its reason only in a title attribute, and the refusal copy does not name the release action (release the lien or wait) in text [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px there is no horizontal overflow and axe is clean of serious or critical… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The first-year bearing gate works and the lot carries its provisional tags` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/No fruit lots in the records\./) · Expected: visible · Timeout: 20000ms.
- **New truth** - `A refused or liened lot cannot be sold, and disposal posts once` fails before its gap marker: Error: POST /sessions/84d841dc-720a-45e1-8906-5b3a32f642ea/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_c0e40b66-2a6d-49c2-81fb-6a4b63070d89","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_perennial_fruit","message":"Unknown argument lotId"}]}} · expect(received).toBe(expecte….
- **New truth** - `Load, chill hours, pounds and dollars carry units; a missing haircut quote is stated,…` fails before its gap marker: Error: locator.evaluate: ReferenceError: UNIT is not defined.



### Notes

- `sell_perennial_fruit` is called with `lotId`, which the tool rejects as an unknown argument (`TURN_INVALID`).
- `locator.evaluate` throws `ReferenceError: UNIT is not defined`: the callback runs in the browser and cannot see constants from the spec's outer scope.
- The bearing-gate test fails before its gap marker: `No fruit lots in the records.` is not shown.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A strawberry card with age, "bears this year", load against 75%, chill hours toward 400, structure condition and resale, and a provisional badge.
- A provisional card naming `FAST_BEARING_PERENNIAL_PROVISIONAL`, explaining that the sale applies a register haircut, and showing the unhaircut value as transparency only.
- A wrap-aware season dial for prune 340-60 and thin 90-150, with today's marker and the next open day.
- Four yield slots with advisory entries excluded and marked, and a structure panel with what removal releases.
- Harvest in year one creating a provisional `FRUIT-<fieldId>-<year>` lot with grade, pounds, book value, haircut percent, unhaircut value, lien and buyer reply.
- A sale preview that applies the haircut before settlement and an in-dialog ticket that repeats it (book value, haircut, net, provisional tag, "Do another") instead of a toast.
- The unhaircut value marked not payable at every outlet, and a refusal that explains the register constant rather than looking like a bug.
- Failure copy for a missed dormant prune, a closing thin window, an overload, frost, a refused lot and a lien, each naming the next valid action.
- The plan queue can stage prune -> thin -> harvest -> sell with the provisional tag carried onto the sale step.
- No raw constant or tool name on a player surface: `FAST_BEARING_PERENNIAL_PROVISIONAL` and `sell_perennial_fruit` live in a title or disclosure.
- Units on every number (%, h, lb, $), icon-plus-words for provisional, a keyboard path establish -> prune/thin -> harvest -> sale, and a 360 px sale gate that is axe-clean with 44 px Sell and Dispose targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strawberry block card: age, bearing, load vs 75%, chill | yes | partial | partial | `perennial-desk.tsx:532-646`; `perennial-plan.ts:182-398` |
| Provisional badge / card on block and lot | no | partial | no | only pest provisional exists: `pest-desk.tsx:627-628,1520-1521`; `field-stand-card.tsx:388` |
| Wrap-aware prune/thin dial | partial | partial | no | `perennial-plan.ts:457-511`; `work-window.ts:57-117`; static strip `work-window-strip.tsx:42-68` |
| Four yield slots, advisory marked | no | no | no | `perennial-plan.ts:400-426` |
| Fruit lot: grade, lb, book value, haircut, unhaircut, lien, reply | partial | partial | no | `perennial-desk.tsx:496-530` shows id/product/quantity/value/grade |
| Haircut in sale preview and ticket | no | no | no | `action-summary.ts:452-488` has no perennial sale branch; `action-dialog.tsx:457-539` |
| Unhaircut value marked not payable | no | no | no | never surfaced; engine refuses non-haircut implicitly `perennial-blocks.ts:1196-1204` |
| First-year harvest into a tagged lot | partial | partial | partial | engine tags `perennial-blocks.ts:1070-1086`; UI drops the tags |
| Refusal / lien recovery copy | partial | partial | partial | codes exist `perennial-blocks.ts:1189-1195`; `language.ts:127-129,327` |
| Plan queue with the sale step | partial | n/a | n/a | `plan-tray.tsx`; no provisional tag on a plan entry |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The provisional disclosure is engine truth (`perennial-blocks.ts:202-232,1060-1085`) but no Guided Farm surface reads it; the only "provisional" badges in the dashboard are pest-pressure ones (`pest-desk.tsx:627-628`).
- The fruit-lot panel prints `valueCents`, which is already the post-haircut value (`perennial-blocks.ts:1064-1069`), with no label saying so; a player sees a plain dollar figure and cannot tell it was halved from an estimate.
- The unhaircut value is never shown, so the prompt's "shown for transparency only" and the sale refusal for demanding it have no UI counterpart.
- The sale is a specialist action (`tool:sell_perennial_fruit`), so the action summary's product/market-quote branch (`action-summary.ts:340-459`) does not apply and the "deal" section shows only the selected lot - no haircut, no net.
- The engine re-discloses `provisionalHaircutPct` and `provisionalUnhaircutValueCents` in the sale result (`perennial-blocks.ts:1244-1254`), but `OutcomeBanner` prints detail values as raw key/value strings (`outcome-banner.tsx:595-607`), so a cents value appears as a bare integer, not money.
- The harvest action is matched by the first global `/harvest/` action (`perennial-desk.tsx:552-554`), not `harvest_perennial_block`, so the first-year harvest can open the wrong tool.
- The block-hub Harvest hint hard-codes "first fruit in year 4 or later" (`perennial-desk.tsx:638`) although strawberry bears in year 1 (`perennial-blocks.ts:191`) - the one block that can bear this year is told it cannot.
- The window strip is a static `role="img"` bar (`work-window-strip.tsx:42-68`); the thin dialog does not show the 90-150 window, the 75% target or a load preview.
- Fruit lots carry no lien, buyer reply, refusal code or dispose verb (`perennial-desk.tsx:496-530`), although the sale path refuses a lien and an unsound grade (`perennial-blocks.ts:1189-1195`).
- The `get_perennial_profiles` disclosure, which already reports the provisional constant and horizon (`tools/registry/perennial-blocks.ts:554-606`), is only reachable as a specialist quick action, not from the block card.
- The record page truncates at 14 fields (`sessions/records.ts:223`), so a fruit lot's provisional fields can fall off the record the player inspects.

## Proposed UX

- **Strawberry card:** "Strawberry planting · PERENNIAL-F-07", chips `1 yr`, `Bears this year`, `Load 70% of 75%`, `Chill 320 of 400 h`, `Structure NAV $4,800`, and an amber `Provisional` chip (icon plus word) whose tooltip says the price is a cautious estimate.
- **Provisional card directly under the header:** "First-year yield and price are provisional. The sale applies a 50% haircut from the source register. The estimate before the haircut is $X; you can sell for $Y." The register constant id appears only in a "Why?" disclosure.
- **Establish dialog:** deal lines for acres, training system factors, establishment cost, owner hours, the first-year bearing fact and the haircut disclosure before confirm - not a post-purchase notice.
- **Season dial:** two wrap-split rows (Prune 340-60, Thin 90-150) with today marker, next open day and keyboard stepping; each opens its care dialog prefilled.
- **Thin dialog:** a load bar against 75%, a bounded percent input defaulted to the current load, per-acre cost and "above target costs berry size".
- **Harvest receipt:** pounds, grade and the lot link, with the provisional badge carried into the lot title.
- **Fruit lot card:** grade, pounds, `Book value $Y (after 50% haircut)`, `Estimate before haircut $X - not payable`, lien chip, buyer reply, and two verbs: Sell and Dispose.
- **Sale gate:** a two-line ticket before confirm - "Estimate before haircut $X" struck through as not payable, then `Haircut 50% (-$Z)` and `You receive $Y` - and the same ticket after settlement with "Do another".
- **Refusal recovery:** a refused grade keeps the lot selected and offers Dispose; a lien keeps it selected and names Release lien or wait.
- **Plan queue:** the sale step carries a provisional chip, and running the plan shows the same haircut ticket per step.
- **Empty state:** "No strawberries yet. This is the one block that can bear this year; the price is provisional until a variety trial exists."

## Data and server needs

- The fruit-lot projection must publish `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` (`perennial-blocks.ts:1078-1085`); today the record projection's field cap (`sessions/records.ts:223`) and the lot view (`perennial-plan.ts:429-455`) drop them.
- Publish lien id and buyer reply on the lot, or a link to the program application that holds the lien (`perennial-blocks.ts:1192-1195`).
- Add the register tolerance to the game context (or a read of the source register) so the haircut percent is a settled engine number, not a UI constant (`perennial-blocks.ts:216-232`; `catalog/source-register.ts:1426,1434`).
- Give `sell_perennial_fruit` a curated action definition with a sale-gate summary, instead of the `tool:` specialist fallback (`action-catalog.ts:2650-2680`).
- Add `NOT_BEARING`, `QUALITY_REFUSED` and `SALE_REQUIRES_LIEN_RELEASE` fruit-specific plain copy with the next action (`language.ts:3-371`).
- Publish prune/thin window state in the block observation (`careWindowData`, `tools/registry/perennial-blocks.ts:120-134`).
- Surface the existing `get_perennial_profiles` provisional entry on the block card rather than only as a tool (`tools/registry/perennial-blocks.ts:592-594`).

## Accessibility

- Keyboard path: field list -> strawberry card -> prune/thin/harvest -> fruit lot -> sale gate -> ticket, with Escape returning focus to the lot row.
- Provisional is icon plus word plus the accessible name; the haircut ticket pairs percent and dollar amounts in a table with headers, never colour alone.
- The load bar, chill hours, pounds and dollars stay tabular and unit-labelled; "not payable" is words, not a strike-through only.
- The season dial is one focusable control with arrow stepping and Home/End.
- Reduced motion: the berries-ripen card change and the count-up settle instantly; no flashing on frost.
- At 360 px the provisional card pairs the two dollar amounts without horizontal overflow; Sell and Dispose are 44 px targets; the sale gate is axe-clean when open.

## Player mental model and learnability

- **Prerequisites:** perennials can be assets before they are crops, this one fruits in year one, and a shown price can be an estimate.
- **Likely misconception:** "The lot is worth the number I see." The provisional card pairs the two numbers and marks the larger one not payable, so the haircut reads as honesty, not a bug.
- **First success:** the first-year harvest and the sale ticket that explains the haircut in one glance.
- **Teaching order:** establish with the provisional disclosure -> prune and thin -> first-year harvest -> haircut sale -> second season comparison.
- **Safe practice:** a practice planting; the sale is previewed with the haircut before it settles.

## Usability risks

- **The haircut is read as a bug or a fee that can be argued away** - prevention: the provisional card names the register constant and explains the estimate; recovery: the ticket repeats the line and the refusal names why no outlet pays it.
- **The unhaircut value is treated as reclaimable** - prevention: it is visually secondary and labelled not payable; recovery: the sale gate explains the register constant.
- **Load is read as a quality score** - prevention: "target 75% - above costs size"; recovery: the thin preview moves the bar toward target.
- **Trust risk: the Harvest button opens an annual harvest tool** - prevention: bind by `harvest_perennial_block`; recovery: the receipt names the block and lot.
- **A liened lot is expected to pay** - prevention: the lien chip on the lot; recovery: the refusal names release or wait.

## Emotional experience and pacing

- **Before:** eager - finally a block that bears this year.
- **During:** hands-on care with a hopeful eye on the lot.
- **After:** satisfaction at a harvest, tempered by the honest haircut.
- **Peak and ending:** the first-year harvest is the peak; the haircut ticket is the ending. Remove the feeling of being cheated by a discount.

## Juice and feedback moments

- **First berries colour** (level 2): the block card shifts to its ripe state and the provisional badge appears; reduced motion: static card; sound: none.
- **Harvest into a lot** (level 2): the pound count settles and the haircut chip appears; reduced motion: final count; sound: a soft basket rustle, opt-in.
- **Haircut sale settles** (level 3): book value, haircut and net land on one ticket with the provisional tag; reduced motion: final ticket; sound: a quiet register chime, opt-in.
- **Second season opens** (level 2): the card carries its history forward; reduced motion: static history; sound: none.

## Open questions

- Is the haircut fixed for the block's life, or should it move with the register tolerance the player can see?
- Is a one-year-bearing block better as a tutorial crop or as a real investment choice?
- How much of the unhaircut value should be visible at all if no outlet can ever pay it?
- Should the provisional tag follow the lot into processing or only until first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The provisional status and haircut are disclosed before establishment and again before sale.
- [ ] The unhaircut value is never presented as payable at any outlet.
- [ ] The first-year bearing gate works and the lot carries its provisional tags into the card and the ticket.
- [ ] Prune and thin windows, including the wrap, are readable and keyboard-operable.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, provisional tags and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; the register constant and `sell_perennial_fruit` stay in a title or disclosure.
- [ ] The haircut is applied in the sale preview and repeated on the in-dialog ticket.
- [ ] A missing haircut quote is stated in words, not shown as 0% or the full amount.
- [ ] A disabled Sell states its reason in text; a test names the reason and the release action.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration (`perennial-blocks.ts:1469-1518`); the UI displays them.
- The provisional haircut and register tolerance are engine and source-register truth (`perennial-blocks.ts:216-232`; `catalog/source-register.ts:1426`); the UI never computes them.
- Owner-hour capacity and care windows are engine truth; buyer grades and lien rules are engine truth (`perennial-blocks.ts:1189-1195`).
