# Strawberry planting block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/22-strawberry-planting.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a sharp honesty defect. The engine fully implements the provisional first-year block and re-discloses the register haircut in the sale result (`src/farmbench/engine/perennial-blocks.ts:206,1054-1077,1239-1243`), but no Guided Farm surface reads it: the fruit-lot panel prints an already-haircut `valueCents` with no label, and the outcome banner prints the haircut details as bare integers (`outcome-banner.tsx:597-604`). The block hub also tells this year-one-bearing crop "first fruit in year 4 or later" (`perennial-desk.tsx:632`). The notable new finding is that the engine data is complete and the presentation is not — the "provisional price" fantasy fails entirely on screen.

## What the prompt asks for

- Scene: acres, training system, age, load against 75%, prune and thin stamps, four yield slots, structure resale, register tolerance, cash and NAV.
- Failures to make legible: prune outside 340–60, thin outside 90–150, overload, frost, a skipped bearing year, an unhaircut price demanded, a relabel or lien, and a removal.
- First mark: a stamp, load, provisional lot tags, structure condition and ledger line — a notice alone is not a mark.
- Stacking: ×0.85 unpruned, the overload term, the 0.05 biennial correction and the age term inside the clamp.
- Reach: structure NAV, owner hours, other blocks, the provisional fruit lot, liens and the next crop.
- Carry-over: stamps, four records, age, condition, resale, provisional tags and an unharvested year.
- Timely notices: overdue prune or thin, the window, block id, the provisional issue and the tool.
- Repair at a price: prune, thin, harvest, sell, repair or remove once.
- Gate and haircut: the lot sells only at haircut book value; no caller label removes it and no outlet pays the unhaircut number.
- Provisional card naming the register constant in a disclosure only, explaining the haircut, and pairing the unhaircut value as explicitly not payable.
- A sale preview that applies the haircut before settlement and repeats it on the in-dialog ticket, not a toast.
- Accessible 360 px pairing of haircut and unhaircut amounts, 44 px Sell/Dispose targets, and Escape/focus return on the sale gate.

## Current UX support

Legend: yes = named surface; partial = generic value/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strawberry card: age, "bears this year", load vs 75%, chill, structure | partial | partial | no | `blockPlan` age/chill/load/NAV/bearing `src/_astro/src/game/perennial-plan.ts:184-347`; no provisional badge |
| Correct first-year bearing statement | no | no | no | Hard-coded "first fruit in year 4 or later" `src/_astro/src/components/game/perennial-desk.tsx:632` |
| Provisional badge/card with constant in a disclosure | no | partial | no | Engine constant `src/farmbench/engine/perennial-blocks.ts:206`; no UI surface reads it |
| Wrap-aware prune 340–60 / thin 90–150 with load preview | partial | partial | no | `WorkWindowStrip` `src/_astro/src/components/game/work-window-strip.tsx:15,46`; no day input or load preview |
| Four yield slots with advisory entries marked | partial | no | no | `vintageTimeline` `src/_astro/src/game/perennial-plan.ts:403`; last five records `perennial-desk.tsx:402-424` |
| Harvest into a tagged `FRUIT-` lot at age 1 | partial | partial | partial | Engine tags lot `src/farmbench/engine/perennial-blocks.ts:1054-1077`; `fruitLots` drops tags `perennial-plan.ts:431-457` |
| Fruit lot: grade, pounds, book value, haircut, unhaircut, lien, reply | partial | partial | no | `fruitLots` reads product/quantity/unit/grade/valueCents `perennial-plan.ts:431-457`; panel `perennial-desk.tsx:496-530` |
| Haircut applied in the sale preview | no | no | no | No curated `sell_perennial_fruit` action (`src/_astro/src/game/action-catalog.ts:2693-2695`); no sale summary branch in `action-summary.ts` |
| Haircut/constant re-disclosed on the ticket | no | partial | no | Engine result fields `perennial-blocks.ts:1239-1243`; banner prints bare values `src/_astro/src/components/game/outcome-banner.tsx:597-604` |
| Unhaircut value marked not payable | no | no | no | Never surfaced; engine refuses non-haircut implicitly |
| Refused/liened lot recovery | no | partial | no | Lien/refusal copy `src/_astro/src/game/language.ts:131-136,327-332`; lot has no lien field |
| Year-boundary stamps, provisional tags, structure value | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no tag carry |
| In-dialog receipt with posted stamp and "Do another" | partial | yes | no | Generic receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043,1129` |

## Gaps

- The provisional disclosure is engine truth (`perennial-blocks.ts:206,1054-1077`) but no Guided Farm surface reads it; the only "provisional" badges in the dashboard are pest-pressure ones (`src/_astro/src/components/game/pest-desk.tsx`).
- The fruit-lot panel prints `valueCents` (`perennial-plan.ts:446,453`), which is already the post-haircut value (`perennial-blocks.ts:1061-1063`), with no label saying so. A player sees a plain dollar figure and cannot tell it was halved from an estimate.
- The unhaircut value is never shown, so "shown for transparency only" and the refusal for demanding it have no UI counterpart.
- The sale is a specialist tool (`sell_perennial_fruit`) with no curated definition (`action-catalog.ts:2693-2695` falls back to raw tool names), so a "deal" section cannot show a haircut or net. `action-summary.ts` has no perennial sale branch.
- Engine result fields `provisionalHaircutPct` and `provisionalUnhaircutValueCents` (`perennial-blocks.ts:1240-1243`) are printed by `receiptRows`/`detailLabel` as raw key/value text (`outcome-banner.tsx:218-235,597-604`) — a cents value appears as a bare integer, not money.
- The block hub hard-codes "first fruit in year 4 or later" (`perennial-desk.tsx:632`) although strawberry bears in year 1 (`perennial-blocks.ts:206`) — the one block that can bear this year is told it cannot.
- Harvest is matched by the first `/harvest/i` action (`perennial-desk.tsx:551-552`), so a strawberry block can open the annual harvest tool.
- Yield history is the last five year records (`perennial-desk.tsx:402-424`), not four slots with provisional tags.
- Fruit lots carry no lien, buyer reply, refusal code or dispose verb (`perennial-plan.ts:431-457`), though the sale path refuses a lien (`language.ts:131-136`).

## Proposed UX

- **Strawberry card:** "Strawberry planting · PERENNIAL-F-07" with chips `1 yr`, `Bears this year`, `Load 70% of 75%`, `Chill 320 of 400 h`, `Structure NAV $4,800` and an amber `Provisional` chip (icon plus word). Replace the year-4 copy (`perennial-desk.tsx:632`) with `yearsToBearing` (`perennial-plan.ts:308`).
- **Provisional card under the header:** "First-year yield and price are provisional. The sale applies a register haircut. The estimate before haircut is $X; you can sell for $Y." The constant id appears only in a "Why?" disclosure.
- **Establish dialog:** deal lines for acres, training system, cost, owner hours, first-year bearing fact and the haircut disclosure before Confirm — not a post-purchase notice.
- **Season dial:** two wrap-split rows (prune 340–60, thin 90–150) with today marker, next open day and arrow stepping; each opens its care dialog prefilled.
- **Thin dialog:** load bar against 75%, a bounded percent defaulted to current load, per-acre cost and "above target costs berry size".
- **Harvest receipt:** pounds, grade and lot link, with the provisional badge carried into the lot title; bind to the perennial harvest tool.
- **Fruit-lot card:** grade, pounds, `Book value $Y (after haircut)`, `Estimate before haircut $X — not payable`, lien chip, buyer reply, and two verbs Sell and Dispose.
- **Sale gate:** a two-line ticket before confirm — estimate struck through as not payable, `Haircut N% (-$Z)`, `You receive $Y` — and the same ticket after settlement with "Do another" (`action-dialog.tsx:1043,1129`).
- **Refusal recovery:** a refused grade keeps the lot selected and offers Dispose; a lien names Release lien or wait (`language.ts:131-136`).
- **Empty state:** "No strawberries yet. This is the one block that can bear this year; the price is provisional until a variety trial exists."

## Data and server needs

- Publish `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` on the fruit-lot view (`perennial-blocks.ts:1075-1077`, `perennial-plan.ts:431-457`), and stop dropping them in the record projection (`records.ts:167,221`).
- Publish lien id and buyer reply on the lot, with the release action named.
- Add the register tolerance to the game context so the haircut is a settled engine number, not a UI constant (`perennial-blocks.ts:206,1055`).
- Curate `sell_perennial_fruit` with a sale-gate summary so no tool name leaks (`action-catalog.ts:2693-2695`).
- Give `outcome-banner.tsx:597-604` money-aware formatting for `*Cents` detail keys instead of `String(value)`.
- Publish `yearsToBearing` per block and retire the hard-coded year-4 copy (`perennial-desk.tsx:632`).
- Redaction/privacy: the register constant is public catalogue truth; liens and buyer replies are the player's own counterparty state.

## Accessibility

- Keyboard path: field list → strawberry card → prune/thin/harvest → fruit lot → sale gate → ticket, with Escape returning focus to the lot row.
- Provisional is icon plus word carried into the accessible name; the haircut ticket pairs percent and dollars in a table with headers, never colour or strike-through alone.
- Load, chill hours, pounds and dollars are tabular and unit-labelled; "not payable" is words.
- The season dial is one focusable control with arrow stepping and Home/End.
- At 360 px the provisional card pairs the two dollar amounts without overflow; Sell and Dispose are 44 px targets; the sale gate is axe-clean when open.
- Reduced motion freezes the berries-ripen change and count-up; sound is opt-in (`ui-state.ts:85`).

## Player mental model and learnability

- **Prerequisites:** perennials can be assets before they are crops; this one fruits in year one; a shown price can be an estimate.
- **Likely misconception:** "the lot is worth the number I see." The provisional card pairs the two numbers and marks the larger one not payable, so the haircut reads as honesty rather than a bug.
- **First success:** the first-year harvest and the sale ticket that explains the haircut in one glance.
- **Teaching order:** establish with the provisional disclosure → prune and thin → first-year harvest → haircut sale → second-season comparison.
- **Safe practice:** a practice planting; the sale is previewed with the haircut before it settles.

## Usability risks

- **The haircut is read as a bug** - prevention: the provisional card names the register constant and explains the estimate; recovery: the ticket repeats the line and the refusal names why no outlet pays it.
- **The unhaircut value is treated as reclaimable** - prevention: mark it visually secondary and not payable; recovery: the gate explains the register constant.
- **The year-4 copy contradicts the year-1 bearing** - prevention: source the bearing year from the engine (`perennial-plan.ts:308`); recovery: the provisional card restates that this block bears this year.
- **A liened lot is expected to pay** - prevention: the lien chip and gate; recovery: the refusal names release or wait.
- **Sell is disabled with an invisible reason** - prevention: state "provisional tag pending" or "lien active" in text; recovery: name the release action.

## Emotional experience and pacing

- **Before:** eager — finally a block that bears this year.
- **During:** hands-on care with a hopeful eye on the lot.
- **After:** satisfaction at a harvest, tempered by the honest haircut.
- **Peak and ending:** the first-year harvest is the peak; the haircut ticket is the ending. Remove the feeling of being cheated by a discount — the disclosure came before the spend.

## Juice and feedback moments

- **First berries colour** (level 2): the block card shifts to its ripe state and the provisional badge appears; reduced motion: static card; sound: none.
- **Harvest into a lot** (level 2): the pound count settles and the haircut chip appears; reduced motion: final count; sound: a soft basket rustle, opt-in (`ui-state.ts:85`).
- **Haircut sale settles** (level 3, earned): book value, haircut and net land on one ticket with the provisional tag; reduced motion: final ticket; sound: a quiet register chime, opt-in. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Is the haircut fixed for the block's life, or should it move with the register tolerance the player can see?
- Is a one-year-bearing block better as a tutorial crop or as a real investment choice?
- How much of the unhaircut value should be visible at all if no outlet can ever pay it, and does the provisional tag follow the lot into processing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The provisional status and haircut are disclosed before establishment and again before sale.
- [ ] The unhaircut value is never presented as payable at any outlet.
- [ ] The first-year bearing gate works and the lot carries its provisional tags into the card and ticket.
- [ ] No card states a bearing year other than the engine's published one.
- [ ] Harvest binds to the perennial block, not a generic `/harvest/i` match.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] The haircut is applied in the sale preview and repeated on the in-dialog ticket as money, not a bare integer.
- [ ] A missing haircut quote is stated in words, not shown as 0% or the full amount.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the sale gate open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration (`src/farmbench/engine/perennial-blocks.ts`); the UI only displays published values.
- The provisional haircut and register tolerance are engine and source-register truth (`perennial-blocks.ts:206,1055`); the UI never computes them.
- Owner-hour capacity, care windows, buyer grades and lien rules are engine truth.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
