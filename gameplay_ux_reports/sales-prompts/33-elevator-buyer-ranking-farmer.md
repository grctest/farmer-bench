# Elevator buyer ranking - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine computes a full net-revenue ranking with headline, basis, premium, drying, freight and queue, and the Market desk exposes it through a "Rank buyers" button plus a standing-only net estimate; but no screen shows the ranked table or a why-this-rank waterfall, competitor activity is never announced, and the quoted-versus-realized comparison exists only as unformatted key/value rows.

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
| Ranked by net with all components | partial | partial | partial | `get_elevator_matrix` ranks by net after basis, premium, drying, freight and queue (`logistics.ts:444-557`, `:804-952`), opened from "Rank buyers" (`destination-board.tsx:132-149`); the board itself lists unranked shared slots (`haul-plan.ts:152-214`), and the result renders as flattened dotted keys (`preview-details.ts:17-63`). |
| Why-this-rank breakdown adds up | no | partial | no | The matrix returns every component (`logistics.ts:929-947`), but there is no waterfall; the settlement waterfall is for ticket cents, not ranking (`settlement-preview.ts:292-347`). |
| Basis/price cannot be typed, reason explained | partial | partial | no | The elevator board has no basis input at all, so the rule is invisible; basis contracts do accept a bounded caller basis (`marketing-contracts.ts:565-580`), which muddies "the market sets it"; no copy explains the distinction. |
| Competitor activity announced | partial | partial | no | Rival bookings lengthen the queue used in ranking (`logistics.ts:290-299`, `:494-530`) and owner shares are projected (`protocol.ts:1181-1197`), but the desk shows only a rotating `ownerId` per slot (`market-depth.tsx:408-428`) and no ticker or change mark. |
| Top-ranked buyer receives grain and pays | partial | partial | partial | `haul_load` books the covering delivery buyer, else the top rank (`logistics.ts:1059-1083`), and settlement returns `rankedBuyerId`, realized premium/basis and `rankedNetRevenueCents` (`logistics.ts:2073-2085`); no confirmation screen repeats the quoted net, and the receipt shows only posted net (`market-depth.tsx:543-618`). |
| Receipt compares quoted versus realized | no | no | no | The persisted receipt has no quoted figure (`protocol.ts:1350-1357`); the realized fields exist in the tool result but are not given a comparison treatment. |
| Full or rejecting buyer re-ranked without losing the load | partial | partial | partial | `SLOT_FULL` and `DELIVERY_DEFERRED` return before the lot moves (`logistics.ts:1363-1393`, `:1638-1652`), and copy exists (`language.ts:217-220`); there is no "Rank again" action carrying the load. |
| Journal/inbox link to the ticket | partial | partial | partial | Inbox entries carry `entityRefs` and `raw` (`manager.ts:197-228`), but no sales receipt is linked from the rank flow. |
| No raw buyer id or JSON on the board | partial | partial | no | Counterparty pickers use the id as the label (`entity-options.ts:255-276`); the outcome banner prints raw detail keys and the code (`outcome-banner.tsx:592-614`). |
| Components unit-labelled, quoted net marked quoted | no | partial | no | Flat details print `String(value)` without money formatting or "/bu" (`outcome-banner.tsx:229-235`, `:598-606`), so `netRevenueCents` reads as a bare number; nothing marks the figure "(quoted)". |
| Destination confirmation repeats net, queue and day beside Choose | no | no | no | There is no Choose step; Rank opens the generic action form (`destination-board.tsx:142-149`, `haul-settle-wizard.tsx:70-78`). |
| Confirmation receipt and a ranking-invariant test | no | partial | no | The generic receipt stage exists (`action-dialog.tsx:883-981`) but names no rank; the prompt's e2e cases are all `test.fixme` stubs (`ux_playwright/specs/sales-prompts/33-elevator-buyer-ranking-farmer.e2e.ts:17-24`). |
| Axe, 360 px, focus return | no | no | no | No waterfall exists to test; the six-column buyer table has no overflow wrapper (`market-depth.tsx:316-364`). |

## Gaps

- The ranked matrix is engine-complete but absent from the desk: the board names it as not published with reasons (`haul-plan.ts:129-145`) even though the tool returns `destinations` with every component and per-buyer remaining capacity (`logistics.ts:929-947`).
- The only on-desk buyer comparison is a standing multiplier over one lot's net quote, explicitly "standing is the only modelled difference between buyers" (`market-depth.tsx:376-380`, `lot-quality.ts:342-364`) - it has no basis, freight, queue or rank.
- The matrix result is not formatted for reading: dotted keys such as `destinations.0.netRevenueCents` become rows with raw values, capped at 12 rows (`preview-details.ts:24-58`, `outcome-banner.tsx:173`, `:217-227`), so the ranking itself (rows beyond the first) is mostly cut.
- Rank is never announced as text; there is no rank column anywhere, and the suspended-last sort is the only ordering (`market-depth.tsx:268-283`).
- No why-this-rank waterfall or its table view; basis and queue attribution live in the Neighbours desk (`competitor-plan.ts:201-235`), far from the sale.
- No competitor ticker and no changed-row marking; market data simply refreshes per turn with no "this board changed since you ranked it" state.
- No destination confirmation, no quoted-net label, and no receipt comparison; `rankingBypassed` is returned when the player picks a non-top buyer (`logistics.ts:871-873`, `:1047-1049`) but no learning recap uses it.
- The rank button is disabled when no action host is present (`destination-board.tsx:136-141`).
- The empty state is "No elevator receiving slots are published this turn" (`destination-board.tsx:90-93`), not a "no elevators buying your crop today" state with alternatives.

## Proposed UX

- **Elevator board** (one card): a header sentence ("Ranked by net after basis, freight and the line"), a crop picker and a bounded quantity stepper with a unit chip, then a table with rank, buyer, headline, basis, freight, queue and net. Rank is text ("#1"), net is bold, and a row's net is marked "(quoted)".
- **Why-this-rank drawer**: selecting a row opens a waterfall from headline to net, one line per component with sign and unit, and a table view toggle for screen readers and narrow screens. Basis is a read-only field with the note "The market sets the basis; you choose where to sell."
- **Competitor ticker**: one line that appears only when a rival booking changes this buyer's queue or offer ("Hansen Co-op took 4 loads - Riverton queue +20 min"), with a refresh that marks changed rows and holds Choose until refreshed.
- **Destination confirmation**: the chosen buyer, quoted net, queue wait and day stamp beside a Choose button; choosing ends on a receipt with rank and "Back to the board".
- **Receipt comparison**: after settlement, quoted net beside realized net with a difference breakdown (queue, grade, fees), and the learning recap if the player chose below #1.
- Primary flow: rank → read the waterfall → choose → confirm → haul and settle → compare.

## Data and server needs

- The matrix result projected into `SalesDeskView` (`protocol.ts:1398-1420`) as typed rows, not a tool-only payload.
- A quoted-net snapshot stored with the booking and settlement, so the receipt can compare quoted with realized (`protocol.ts:1350-1357` carries posted net only).
- Board change detection between turns for the "changed since you ranked it" state; owner shares are already projected (`protocol.ts:1181-1197`).
- Competitor booking events that name the buyer and the queue delta, from the existing competitor slot model (`logistics.ts:290-299`).
- Per-buyer receiving capacity and distance/terms, which the engine computes inside the matrix.
- Rank context kept across refresh so a re-rank does not lose the player's place.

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
