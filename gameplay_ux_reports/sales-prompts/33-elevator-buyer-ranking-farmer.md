# Elevator buyer ranking - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine computes and sorts a full net-revenue ranking with headline, basis, premium, drying, freight and queue, and "Rank buyers" is now wired to it from both the Settlement desk and the Haul & settle wizard with the lot pre-filled; but no screen renders the ranked list as a table or a why-this-rank waterfall, competitor activity is never announced, full buyers silently disappear from the ranking, and nothing compares quoted with realized net.

## What the prompt asks for

- Net revenue as the ranking the player sees, with every component exposed: headline, basis, freight and wait.
- Teaching that the best headline is not always the best net.
- Competitor activity visible when it matters: a busy rival changes the queue or offer, and the player sees it.
- A guarantee that the buyer ranked first is the one that receives the grain and pays the quoted net.
- A basis field the player can try to type into, learning that the market sets it.
- Guided Farm: the Market > Elevators board, a "rank buyers" action, the destination confirmation and the receipt.
- Manual: the buyer alternatives table, the basis readout and the haul destination form.
- AI cockpit: the model's ranked alternatives, chosen destination and realized versus quoted net.
- A table per buyer with rank number; a why-this-rank waterfall drawer; a competitor ticker; a destination confirmation with the quoted net and day stamp; a receipt comparing quoted and realized net.
- Refresh that marks changed rows and blocks Choose until refreshed.
- A learning recap ("You chose #2; #1 would have netted $X more after the queue").
- Warnings: "Headline higher but net lower after freight", "Basis can only be set by the market", "This board changed - refresh".
- Accessibility: numbers and text instead of medal colours, a table view of the waterfall, tabular units, reduced motion for the board shuffle, keyboard-operable sorting and rows, Escape returning focus, 360 px stacked labelled rows, and rank announced as "Rank 1 of 5".

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ranked by net with all components | partial | partial | partial | `get_elevator_matrix` builds one offer per eligible buyer and sorts by `netRevenueCents` then wait then id (`logistics.ts:432-526`, `elevator.ts:655-693`); it is opened from the board and the wizard (`destination-board.tsx:169-186`, `haul-settle-wizard.tsx:65-79`); the board itself lists unranked shared slots (`haul-plan.ts:154-214`) and the result renders as flattened dotted rows (`preview-details.ts:20-64`, `outcome-banner.tsx:596-609`). |
| Why-this-rank breakdown adds up | no | partial | no | The matrix returns every component per buyer (`logistics.ts:914-932`), but there is no waterfall; the preview flattens at most three destinations and 40 keys (`preview-details.ts:4-8`, `:44-52`), and the settlement waterfall is for ticket cents, not ranking (`settlement-preview.ts:143-210`). |
| Basis/price cannot be typed, reason explained | partial | partial | no | The elevator board has no basis input at all, so the rule is invisible; a basis contract clamps a caller basis to the engine cap (`marketing-contracts.ts:592-598`) and a min-price floor to a band around the offer (`:580-591`), and no copy explains when basis is the player's choice. |
| Competitor activity announced | partial | partial | no | Rival bookings lengthen the queue used in ranking (`logistics.ts:283-291`, `:479-487`) and owner shares are projected (`protocol.ts:1286-1290`) and listed in the market desk (`market-depth.tsx:718-729`), but there is no ticker or changed-row mark. |
| Top-ranked buyer receives grain and pays | partial | partial | partial | `haul_load` uses the covering booking's buyer, else the top rank (`logistics.ts:1042-1068`), and settlement returns `rankedBuyerId`, realized premium/basis and `rankedNetRevenueCents` (`logistics.ts:2066-2084`); no confirmation repeats the quoted net and the receipt shows only posted net (`market-depth.tsx:856-924`). |
| Receipt compares quoted versus realized | no | no | no | The persisted receipt has no quoted figure (`protocol.ts:1457-1464`); the realized fields exist only in the tool result. |
| Full or rejecting buyer re-ranked without losing the load | partial | partial | partial | `SLOT_FULL` returns before the lot moves (`logistics.ts:1069-1087`, `:1346-1378`), but buyers with less remaining capacity than the load are filtered out of the ranking entirely (`logistics.ts:470-478`) and no "Rank again" action carries the load. |
| Journal/inbox link to the ticket | partial | partial | partial | Results render in the receipt and banner (`action-dialog.tsx:1080-1109`), but no sales receipt is linked from the rank flow. |
| No raw buyer id or JSON on the board | partial | partial | no | Counterparty pickers use the id as the label (`entity-options.ts:271-275`), receiving-day rows print the raw slot id (`destination-board.tsx:38`), and the banner prints raw detail keys and the code (`outcome-banner.tsx:596-615`). |
| Components unit-labelled, quoted net marked quoted | no | partial | no | Flat details print `String(value)` (`outcome-banner.tsx:596-609`), so `netRevenueCents` reads as a bare number; nothing marks a figure "(quoted)". |
| Destination confirmation repeats net, queue and day beside Choose | no | no | no | There is no Choose step; Rank opens the generic action form from the board or wizard (`destination-board.tsx:179-186`, `haul-settle-wizard.tsx:71-79`). |
| Confirmation receipt and a ranking-invariant test | no | partial | no | The generic receipt exists and ends with "Do another" (`action-dialog.tsx:1043-1133`) but names no rank; the e2e spec asserts the engine invariant and marks the UI expectations as expected failures (`ux_playwright/specs/sales-prompts/33-elevator-buyer-ranking-farmer.e2e.ts`). |
| Axe, 360 px, focus return | no | no | no | No waterfall exists to test; the buyer comparison is a six-column table with no overflow wrapper (`market-depth.tsx:595-672`). |

## Gaps

- The ranked matrix is engine-complete but absent from the desk: the board names it as not published with reasons (`haul-plan.ts:131-147`) even though the tool returns `destinations` with every component and per-buyer remaining capacity (`logistics.ts:914-932`).
- The only on-desk buyer comparison is a standing multiplier over one lot's net quote, explicitly "standing is the only modelled difference between buyers" (`market-depth.tsx:685-689`) - it has no basis, freight, queue or rank.
- The matrix result is not formatted for reading: previews flatten nested values to dotted keys with at most three array entries and 40 keys (`preview-details.ts:4-8`, `:44-52`), while committed results keep only 20 top-level scalars (`manager.ts:337-351`), so the `destinations` array never reaches the player at all.
- Rank is never announced as text; there is no rank column anywhere, and the suspended-last sort is the only ordering (`market-depth.tsx:542-559`).
- No why-this-rank waterfall or its table view; basis and queue attribution live in the Neighbours desk (`competitor-plan.ts:208-234`), far from the sale.
- No competitor ticker and no changed-row marking; market data simply refreshes per turn with no "this board changed since you ranked it" state.
- No destination confirmation, no quoted-net label, and no receipt comparison; `rankingBypassed` is returned by the matrix and the haul (`logistics.ts:856-857`, `:1033-1034`) but no learning recap uses it.
- The rank button is disabled when no action host is present (`destination-board.tsx:169-186`).
- The empty state is "No elevator receiving slots are published this turn" (`destination-board.tsx:138-141`), not a "no elevators buying your crop today" state with alternatives.
- New: a buyer that is full (remaining capacity below the load) vanishes from the ranking instead of appearing with a "full" reason (`logistics.ts:470-478`), so the player cannot tell "not buying" from "no room".
- New: when a lot is passed, the quantity input is silently ignored - the tool uses the lot's whole quantity (`logistics.ts:813-815`) - while the form still shows a bounded quantity stepper (`action-fields.ts:1057-1061`).
- New: an unknown `dest` override is refused with a list of raw buyer ids (`logistics.ts:845-854`), and `rankingBypassed` is not surfaced anywhere in the client.

## Proposed UX

- **Elevator board** (one card): a header sentence ("Ranked by net after basis, freight and the line"), a crop picker and a bounded quantity stepper with a unit chip, then a table with rank, buyer, headline, basis, freight, queue and net. Rank is text ("#1"), net is bold, and a row's net is marked "(quoted)".
- **Why-this-rank drawer**: selecting a row opens a waterfall from headline to net, one line per component with sign and unit, and a table view toggle for screen readers and narrow screens. Basis is a read-only field with the note "The market sets the basis; you choose where to sell."
- **Competitor ticker**: one line that appears only when a rival booking changes this buyer's queue or offer ("Hansen Co-op took 4 loads - Riverton queue +20 min"), with a refresh that marks changed rows and holds Choose until refreshed.
- **Destination confirmation**: the chosen buyer, quoted net, queue wait and day stamp beside a Choose button; choosing ends on a receipt with rank and "Back to the board".
- **Receipt comparison**: after settlement, quoted net beside realized net with a difference breakdown (queue, grade, fees), and the learning recap if the player chose below #1.
- Primary flow: rank → read the waterfall → choose → confirm → haul and settle → compare.

## Data and server needs

- The matrix result projected into `SalesDeskView` (`protocol.ts:1505-1529`) as typed rows, not a tool-only payload.
- A quoted-net snapshot stored with the booking and settlement, so the receipt can compare quoted with realized (`protocol.ts:1457-1464` carries posted net only).
- Board change detection between turns for the "changed since you ranked it" state; owner shares are already projected (`protocol.ts:1286-1290`).
- Competitor booking events that name the buyer and the queue delta, from the existing competitor slot model (`logistics.ts:283-291`).
- Per-buyer receiving capacity and distance/terms, which the engine computes inside the matrix (`logistics.ts:470-478`, `:914-932`).
- Rank context kept across refresh so a re-rank does not lose the player's place.
- Whether a lot's quantity or the stepper wins, stated on the form instead of silently preferring the lot (`logistics.ts:813-815`).

## Accessibility

- The board is a real table with a caption and `th` scopes; rank is announced as text ("Rank 1 of 5") and never by medal colour.
- Sortable columns and rank rows are keyboard operable; Enter opens the waterfall, Escape closes it and returns focus to the buyer row.
- The waterfall has a table view and a text summary ("Headline $4.20 - basis $0.15 - freight $0.08 - queue $0.03 = net $3.94/bu").
- Queue minutes and money use tabular figures with units; net components are all unit-labelled.
- Reduced motion disables the row shuffle and keeps the sorted result.
- At 360 px the board becomes stacked buyer rows with labelled pairs (rank, net, then headline, basis, freight, queue) and no horizontal overflow.
- Axe-clean board and drawer.

## Player mental model and learnability

- **Prerequisites:** the student can read a bid, a quantity and a delivery cost.
- **Likely misconception:** the top headline price is the top buyer. Basis, freight and queue can reorder the board, and the rank column is the honest one.
- **First success:** rank buyers, open the waterfall, choose the top net destination, and see the receipt match the quoted net.
- **Teaching order:** headline only, then the net column, basis as market-set, freight, queue, competitor activity, and finally the receipt comparison.
- **Safe practice:** two buyers at first with headline only; the waterfall is read-only, so trying to type a basis only teaches the rule.

## Usability risks

- **Picking by headline** - prevention: the rank number sits beside net, not the headline; recovery: the recap shows what #1 would have netted.
- **Trying to set a basis** - prevention: the field is read-only with "Basis can only be set by the market"; recovery: the explanation names who sets it and where a basis contract differs.
- **Acting on a board that changed** - prevention: changed rows are marked and Choose is blocked until refresh; recovery: refresh keeps the player's rank context.
- **Expecting quoted net to equal realized net** - prevention: the receipt compares both; recovery: a breakdown of queue, grade and fees explains the difference.
- **A missing component read as zero** - prevention: an unavailable basis or queue says "not published" and the net is marked provisional; recovery: refresh before choosing.
- **Reading a rank as a promise** - prevention: the quoted net is labelled "(quoted)" next to the rank; recovery: the receipt's realized comparison is the settled truth.
- **A full buyer read as not buying** - prevention: full buyers stay listed with "full today" and the reason; recovery: the next open day is offered (`logistics.ts:1349-1378`).

## Emotional experience and pacing

- **Before:** competitive curiosity - "who really pays best?"
- **During:** analytical pleasure in the waterfall and the rank flip.
- **After:** vindication when realized matches quoted; a fair lesson when it does not.
- **Peak and ending:** the rank reveal is the peak; the receipt comparison is the ending. Remove cynicism: the board is honest even when the headline misleads.

## Juice and feedback moments

- **Rank shuffle** (level 2): rows reorder by net with rank numbers settling into place; reduced motion: the sorted table appears statically; sound: none.
- **Waterfall drawer** (level 1): the headline steps down to net one component at a time; reduced motion: the table view; sound: none.
- **Competitor ticker** (level 2): the line slides in only when it changes something; reduced motion: a static line; sound: none.
- **Receipt comparison** (level 2): quoted and realized net align and any difference expands its explanation; reduced motion: same; sound: none.

## Open questions

- Do students trust a rank column that disagrees with the headline?
- Is the competitor ticker informative or noise once it fires a few times?
- Should the first comparison be a win or a loss to teach the lesson?

## Acceptance criteria

- [ ] Buyers are ranked by net revenue with headline, basis, freight and queue visible.
- [ ] The "why this rank" breakdown adds up from headline to net.
- [ ] The player cannot enter a basis or price, and the reason is explained.
- [ ] Competitor activity that changes queue or price is announced where the player will see it.
- [ ] The top-ranked buyer chosen by the player is the one that receives the grain and pays.
- [ ] The receipt compares quoted and realized net with any difference explained.
- [ ] A full or rejecting buyer offers a re-rank path without losing the load.
- [ ] The result appears in the journal and inbox and links to the ticket.
- [ ] No raw buyer id, basis value as an id or JSON appears on the board; each buyer is shown by name.
- [ ] Every net component is unit-labelled and the quoted net is marked as quoted until the receipt.
- [ ] The destination confirmation shows the quoted net and queue beside Choose before commitment.
- [ ] Choosing ends on a confirmation receipt, and a test names the ranking invariant: the chosen buyer receives the grain and pays the quoted net, or the difference is explained.
- [ ] The board is axe-clean, has no horizontal overflow at 360 px in its stacked form, and the waterfall drawer returns focus on Escape.

## Core dependencies (out of scope)

- Basis formation, freight rates, queue throughput and competitor behaviour are engine calibration and simulation.
- Which buyers exist and their receiving capacity are catalog truth.
- Standing effects on offers belong to the reputation system.
