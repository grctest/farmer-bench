# Elevator buyer ranking - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already ranks haul destinations by net revenue (`get_elevator_matrix`) and the market desk shows queue, fee bands and buyer standing, but no UI board ranks buyers by net, the per-buyer comparison table is passed no lot, and quoted versus realized net is never shown side by side.

## What the prompt asks for

- An elevator board with one row per buyer carrying headline, basis, freight, queue, net and a rank number.
- A "why this rank" drawer that walks from headline down to net, one line per component.
- A competitor ticker that appears only when rival activity really changes the queue or offer.
- A destination confirmation naming the chosen buyer, the quoted net and the day stamp.
- A receipt comparison of quoted net versus realized net, with any difference explained.
- A `Rank buyers` action, and a `Refresh board` that marks changed rows.
- A basis readout the player cannot edit, with the reason ("the market sets it") stated.
- A full or rejecting buyer path that re-ranks without losing the load.
- A learning recap ("You chose #2; #1 would have netted $X more after the queue").
- An AI cockpit showing the ranked alternatives the model saw, its chosen destination and realized versus quoted net.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ranked buyer board with components | no | partial | partial | `get_elevator_matrix` sorts destinations by net revenue and prints basis, premium, freight, wait, capacity and ticket lines (`src/farmbench/tools/registry/logistics.ts:798-946`); the UI only renders it as a generic tool result |
| Buyer comparison table in the market desk | no | partial | no | `BuyerBoard` has a `Net by buyer · estimate` table (`market-depth.tsx:284-321`) but `MarketDesk` calls it without a lot (`market-desk.tsx:700-703`), so `buyerComparison` never runs (`lot-quality.ts:321-343`) |
| Queue and capacity visible | partial | yes | no | Elevator queue, booked units and slots (`market-depth.tsx:337-376`) from the `sales.elevator` slice (`observe-views.ts:1497-1532`, `protocol.ts:738-746`) |
| Basis readout, read-only | no | partial | no | Basis quotes are a table in the Neighbours desk (`neighbours-desk.tsx:557-590`, `competitor-plan.ts:186-204`); no basis field is locked with a reason |
| Why-this-rank waterfall | no | no | no | `ticketWaterfall` exists only for settlement details (`settlement-preview.ts:262-279`, `action-dialog.tsx:264-280`), not for a buyer ranking |
| Competitor ticker on real changes | no | no | no | Competitor queue is an engine input (`logistics.ts:480`, `elevator.ts:1354-1366`); shared capacity is a static table in Neighbours (`neighbours-desk.tsx:480-555`) |
| Destination confirmation with quoted net and day stamp | no | partial | no | `schedule_delivery` opens a generic schema form; no quoted net or board day stamp is shown before booking |
| Receipt quoted vs realized net | no | partial | no | Settlement desk reconciles ticket net vs posted (`settlement-desk.tsx:518-569`, `ticket-reconcile.ts:40-72`); no quoted-at-ranking comparison, and marketing signals show only a receipts total (`market-depth.tsx:546-551`) |
| Re-rank after a full or rejecting buyer | no | partial | no | Ranking filters buyers by remaining capacity (`logistics.ts:481-489`); the refusal surfaces `remaining` (`market-channels.ts:942-957`) but no re-rank path |
| Learning recap after settlement | no | no | no | No component compares the chosen rank with the best alternative |
| AI ranked alternatives and realized net | no | no | partial | `AIScreen.tsx` streams logs and the decision timeline; the run transcript lists tool calls, not the ranked offers or quoted-vs-realized |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or engine data with no player surface; no = nothing in the dashboard.

## Gaps

- The honest ranking is invisible in the farm UI. `get_elevator_matrix` computes `rankedBuyerId`, `rankingBypassed` and per-destination net (`logistics.ts:865-941`), but the Guided Farm market desk shows only the queue card and a flat buyer list.
- The one comparison table that exists is dead code in practice: `buyerComparison` needs `lot.buyerStandingMultiplier` (`lot-quality.ts:325-326`), and the lot never reaches `BuyerBoard` from `market-desk.tsx:700-703`.
- Headline, basis, freight and wait are never shown together. Basis lives in Neighbours (`neighbours-desk.tsx:557`), freight and queue cost in the elevator card (`market-depth.tsx:359-374`), and the net quote on the lot table (`market-depth.tsx:132-134`).
- There is no rank action that keeps the ranked list on screen; `rank-buyers` in the catalog (`action-catalog.ts:762-767`) just opens `get_elevator_matrix` as a form.
- No destination confirmation carries the quoted net and day stamp, so the player books a slot without a promise to compare against.
- The settlement receipt compares ticket net with posted cash (`settlement-desk.tsx:518-569`) but not with the net quoted when the destination was ranked, so the queue and grade differences are unattributed.
- No competitor ticker and no changed-row marking; the board cannot go stale because there is no board.
- Basis is engine-priced (`logistics.ts:507-518`) but no field is presented as read-only with the reason.
- The AI cockpit shows tool names and errors (`decision-trace-panel.tsx:107-158`) but not the ranked alternatives or whether the model followed them.

## Proposed UX

- **Elevators board (Market desk, Guided Farm default).** One table sorted by net: `#` badge, buyer name, headline, basis, freight, queue, net and a `Choose` button. A summary sentence above it: `Riverton ranks #1: best net after freight and a 2-day queue.` Changed rows get a `changed` chip after a refresh.
- **Why-this-rank drawer.** Opening a row shows a waterfall: `Headline $5.12`, `+ basis $0.04`, `- freight $0.10`, `- queue $0.04`, `= net $5.02/bu`, each with its unit and a one-line cause (`freight: 78 km × $0.0013/km × 2 loads`). A `Table view` toggle gives the same lines as a plain table.
- **Destination confirmation.** After `Choose`: `Riverton - quoted net $5.02/bu for 1,000 bu, as of day 142`, with the queue estimate and `Book delivery` / `Back to board` / `Refresh and re-rank`.
- **Competitor ticker.** A single line above the board that appears only on a real change: `Hansen Co-op took 4 loads - Riverton queue +20 min, net -$0.03`. It links to the changed row.
- **Receipt comparison.** On settle: `Quoted net $5,020` versus `Realized net $4,960`, then `Difference -$60: queue 18 min longer ($36), grade discount ($24)`, with `Accept` and `Ask the elevator to review` (the existing mismatch advice, `settlement-desk.tsx:562-567`).
- **Learning recap.** After the receipt closes: `You chose #2. #1 would have netted $180 more after its queue.` It is dismissible and does not block.
- **Basis field.** Wherever basis appears in a form it is disabled with `Basis is set by the market - you cannot enter it`, plus a link to the basis glossary entry (`glossary.ts:281-286`).
- **Primary flow:** board -> rank -> inspect row -> waterfall -> choose -> confirm -> haul -> settle -> receipt comparison -> recap.

## Data and server needs

- Project the `get_elevator_matrix` destination rows into `TurnContext`: buyerId, rank, disposition, netRevenueCents, premiumCentsPerBu, basisCentsPerBu, discountCents, dryingCents, transportCostCents, queueWaitHours, queueIdleCostCents, remainingCapacityBu and a quoted-at day stamp (`logistics.ts:923-941`).
- Add haul distance and truck loads per buyer so the freight line in the waterfall is attributable, not just a total (`logistics.ts:492-535`).
- Carry the chosen destination's quoted net into the booking confirmation payload and persist it against the delivery booking so the receipt can compare it.
- Return a structured realized-vs-quoted breakdown from `settle_elevator`: queue minutes and cost, grade discount, drying, handling and fees, each with a label (`elevator.ts:914-1048`).
- Publish competitor queue changes as a stable diff (buyer, before/after queue, cause) instead of a static slot table.
- Mark quotes stale by day, mirroring the advice-signal `stale` treatment (`market-depth.tsx:512-520`).
- Redaction: publish the applied basis and net, never the formation inputs; `rankHaulDestinations` already treats basis and premium as engine inputs (`logistics.ts:507-518`).

## Accessibility

- Rank is shown as a number and text (`#1 best net`), never only a medal colour.
- The waterfall has a table view and every value carries its unit and sign.
- Queue time in hours/days and money are tabular with units; estimates are labelled `estimate` and the settled receipt `settled`.
- Keyboard path: Market > Elevators > Rank > row > Choose > Confirm, with focus returned to the row after the drawer closes.
- Reduced motion disables the row shuffle; the board re-sorts instantly.
- Mode labels stay visible: `Guided Farm` on the board, `Manual` + `Human` on the destination form, `AI` on the cockpit trace, `Practice, unranked` in a sandbox session.

## Player mental model and learnability

- **Prerequisites:** the student can read a bid, a quantity and a delivery cost, and knows a queue wastes time.
- **Likely misconception:** the highest headline price is the best buyer. Basis, freight and the queue can reorder the board, and the rank column is the honest one.
- **First success:** rank buyers, open the waterfall, choose the top-net destination and see the receipt match the quoted net on the first haul.
- **Teaching order:** headline only (two buyers) -> the net column -> basis as market-set -> freight -> queue -> competitor activity -> receipt comparison.
- **Safe practice:** the waterfall is read-only and the board is a preview; trying to type a basis teaches the rule, and a sandbox haul never risks a real load.

## Usability risks

- **Picking by headline** - prevention: the rank badge sits beside net, and the net column is the sorted column; recovery: the recap shows what #1 would have netted.
- **Trying to set a basis** - prevention: the field is read-only with the reason and a glossary link; recovery: the drawer names who sets it (`market`).
- **Acting on a stale board** - prevention: changed rows are marked and the day stamp is on the confirmation; recovery: a `This board changed since you ranked it - refresh` warning before choosing.
- **Trust risk: quoted net not matching realized net** - prevention: the receipt labels `Quoted estimate` and `Realized settled` and attributes every difference line; recovery: `Ask the elevator to review` stays available beside `Accept`.
- **Losing the load when a buyer is full** - prevention: capacity is on the row and the choose button disables with `full today`; recovery: `Rank again` shows the next best without unloading the truck.

## Emotional experience and pacing

- **Before:** competitive curiosity - "who really pays best?"
- **During:** analytical pleasure while the waterfall flips the rank the headline suggested.
- **After:** vindication when realized matches quoted; a fair lesson when it does not, because every difference is attributed.
- **Peak and ending:** the rank reveal is the peak; the receipt comparison plus recap is the ending. Remove cynicism: the board is honest even when the headline misleads.

## Juice and feedback moments

- **Rank shuffle** (level 2): rows reorder by net with rank badges settling and the summary sentence updating; reduced motion: instant sorted table; sound: none.
- **Waterfall drawer** (level 1): components step down from headline to net one line at a time; reduced motion: all lines at once; sound: none.
- **Competitor ticker** (level 2): the line slides in once per real change, with a link to the row; reduced motion: static line; sound: none.
- **Receipt comparison** (level 2; level 3 on the first top-net haul): quoted and realized align and the difference lines expand; reduced motion: same content; sound: none.

## Open questions

- Do students trust a rank column that disagrees with the headline, or do they still click the highest price?
- Is the competitor ticker informative or noise when it appears mid-decision?
- Should the first receipt comparison be a win or a loss to teach the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Buyers are ranked by net revenue with headline, basis, freight and queue visible.
- [ ] The "why this rank" breakdown adds up from headline to net.
- [ ] The player cannot enter a basis or price, and the reason is explained.
- [ ] Competitor activity that changes queue or price is announced where the player will see it.
- [ ] The top-ranked buyer chosen by the player is the one that receives the grain and pays.
- [ ] The receipt compares quoted and realized net with any difference explained.
- [ ] A full or rejecting buyer offers a re-rank path without losing the load.

## Core dependencies (out of scope)

- Basis formation, freight rates, queue throughput and competitor behavior are engine calibration and simulation.
- Which buyers exist and their receiving capacity are catalog truth.
- Standing effects on offers belong to the reputation system; the UI only displays the applied multiplier.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The honest ranking is invisible in the farm UI. `get_elevator_matrix` computes `rankedBuyerId`, `rankingBypassed` and per-destination net (`logistics.ts:865-941`), but the Guided Farm market desk shows only the queue card and a flat buyer list.
  - The one comparison table that exists is dead code in practice: `buyerComparison` needs `lot.buyerStandingMultiplier` (`lot-quality.ts:325-326`), and the lot never reaches `BuyerBoard` from `market-desk.tsx:700-703`.
  - Headline, basis, freight and wait are never shown together. Basis lives in Neighbours (`neighbours-desk.tsx:557`), freight and queue cost in the elevator card (`market-depth.tsx:359-374`), and the net quote on the lot table (`market-depth.tsx:132-134`).
  - There is no rank action that keeps the ranked list on screen; `rank-buyers` in the catalog (`action-catalog.ts:762-767`) just opens `get_elevator_matrix` as a form.
  - No destination confirmation carries the quoted net and day stamp, so the player books a slot without a promise to compare against.
  - The settlement receipt compares ticket net with posted cash (`settlement-desk.tsx:518-569`) but not with the net quoted when the destination was ranked, so the queue and grade differences are unattributed. - likely addressed - verify (matches delivered: settlement receipt)
  - No competitor ticker and no changed-row marking; the board cannot go stale because there is no board.
  - Basis is engine-priced (`logistics.ts:507-518`) but no field is presented as read-only with the reason.
  - The AI cockpit shows tool names and errors (`decision-trace-panel.tsx:107-158`) but not the ranked alternatives or whether the model followed them.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
