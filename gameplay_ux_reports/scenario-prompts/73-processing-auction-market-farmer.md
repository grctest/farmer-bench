# Processing-and-auction market - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/73-processing-auction-market-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The catalog exposes the outlet verbs — `send_to_processing`, `cull_livestock`, `manage_livestock action=auction`, `manage_markets action=weight` — (`src/_astro/src/game/action-catalog.ts:1191-1224`, `:787-791`), the engine publishes an `auctions` slice with hammer/reserve logic (`src/farmbench/engine/observe-views.ts:1502-1527`), and the Market desk shows Auctions, Culls and Disposal as raw slices plus settlement receipts (`src/_astro/src/components/game/market-desk.tsx:1309-1343`). Lot quality is itemized well in `lot-quality.ts:39-174` (moisture, mycotoxin index, wet-holding hours, dockage, grade), and `market-depth.tsx:587` tells a player to use the cull/disposal route when buyers are suspended. Missing: a Sale-line header, a herd strip with gate clocks, a two-column processor-vs-auction net comparison, a processor slot/pickup queue, a movement-certificate drawer, a transport-welfare-capped head stepper, and an exit recap. The two settlement paths (auction cash vs processor receivable) are not separated in a tray.

## What the prompt asks for

- **See readiness:** sale-ready head, withdrawal/quarantine/standstill clocks, processor capacity, transport welfare limits and weight-class timing.
- **Choose on net:** processor slots versus auctions after commission, yardage and shrink, with species-appropriate pricing.
- **Respect gates:** the same gates across auction, processor delivery, cull, on-farm processing and product sale, with rollback.
- **Weight advice:** advisory only, never a price or a gate bypass.
- **Settle once:** auction cash, receivables, pickup settlement, lots and fees post exactly once; NAV counts herds/inventory/receivables without double counting.
- **Repeat discipline:** a second sale cycle and a view of misrouting, blocked sales and missed pickups.
- **Receipt:** every outlet keeps gavel/processor price, commission, yardage, shrink, fees and net until dismissed.
- **Bounded head:** 1 to pen head, default all sale-ready, capped by transport welfare limit.
- **Pickup day:** a day list with capacity left; a full day disabled with "full" and the next open day named.
- **Exit recap:** head and net by outlet, blocked sales and reasons, missed pickups and NAV.
- **Accessibility:** keyboard, no colour-only gate status, kg with lb secondary, table view, 360 px stacked comparison, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processor / auction / cull / process verbs | yes | yes | partial | `action-catalog.ts:1191-1224`, `:802-822` |
| Auction slice with hammer/reserve | partial | partial | partial | `observe-views.ts:1502-1527`; raw at `market-desk.tsx:1329-1333` |
| Cull slice with state-derived quote | partial | partial | partial | `observe-views.ts:1554-1587`; raw at `market-desk.tsx:1334-1338` |
| Lot quality itemization (moisture, mycotoxin, wet holding, dockage) | yes | yes | partial | `lot-quality.ts:39-174`; `storage-desk.tsx:180-206` |
| Settlement receipts board | yes | partial | partial | `market-desk.tsx:1310` `SettlementReceiptBoard`; `desk-views.ts:25-29` |
| Sale-line header with gate clocks and capacity | no | no | no | No such header component; gate parts in `herd-plan.ts:855-880` only |
| Two-column processor vs auction net comparison | no | partial | no | No comparison view; separate verbs at `action-catalog.ts:1191-1208` |
| Processor slot queue with pickup day list | no | partial | partial | `schedule_delivery` verb at `action-catalog.ts:720-724`; no slot view |
| Movement certificate drawer | no | partial | no | No movement UI in `programs-desk.tsx:31-33` (it matches programs/certification, not livestock movement) |
| Shared sale gates across outlets | partial | partial | no | One gate `herd-plan.ts:855-880`; lot quality adds sale-side checks (`lot-quality.ts:151-174`) |
| Transport-welfare-capped head stepper | no | no | no | `action-fields.ts:846-856` generic `head`, no welfare cap |
| Weight advice labelled advisory | partial | partial | no | `manage_markets action=weight` verb (`action-catalog.ts:787-791`); no advisory label on a card |
| NAV without double counting | partial | partial | partial | `season-recap.ts:210-213` has NAV and herd-value rows; no outlet-by-outlet recap |
| In-dialog receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316` |

## Gaps

- **No Sale-line header or herd strip.** There is no always-visible readiness view with head, gate clocks, capacity and auction day; `market-desk.tsx:1309-1343` is a stack of raw slices.
- **No outlet comparison.** Processor and auction are separate verbs (`action-catalog.ts:1191-1208`) with no side-by-side commission, yardage, shrink, slot availability, receivable date and cash-today.
- **Gates are not shown per outlet.** One ordered gate exists (`herd-plan.ts:855-880`), but the prompt requires identical gates on auction, processor, cull, on-farm processing and product sale, with a blocked sale consuming nothing.
- **No processor queue or pickup-day chips.** `schedule_delivery` exists (`action-catalog.ts:720-724`) but no capacity-by-day list, "full" reason or next open day is rendered.
- **No movement certificate drawer.** `programs-desk.tsx:31-33` filters programs/certification/audit records, not livestock movement certificates; no certificate/standstill side panel exists on the Market desk.
- **No transport-welfare head cap.** `action-fields.ts:846-856` has generic `head` with no max or welfare limit.
- **Weight advice is a verb, not a labelled card.** `action-catalog.ts:787-791` exposes `manage_markets action=weight`, but nothing marks its output advisory or prevents it becoming a price.
- **No exit recap.** `season-recap.ts:210-213` has NAV and herd value, not head/net by outlet, blocked sales or missed pickups.
- **MC parity gap:** MC-01 aside, the sale path's temperature gate disclosure is handled for milk (`dairy-plan.ts:402-520`) but not generalized to livestock product sales.
- **Trust risk:** the Auctions slice is raw (`market-desk.tsx:1329-1333`), so a player cannot distinguish expected bid from settled gavel or cash from receivable.

## Proposed UX

Reuse the Market desk (`office-dialog.tsx:278`), the auction/cull slices (`observe-views.ts:1502-1587`), `lot-quality.ts:39-174`, the settlement receipts board (`market-desk.tsx:1310`), `herd-plan.ts` sale gate (`:855-880`) and the action dialog/receipt (`action-dialog.tsx:1043-1112`); add no new desk.

- **Sale-line header** (always visible on the Market desk): head ready by species, gate chips (withdrawal, quarantine, standstill) with days remaining, processor slots left today, next auction day, cash and receivables.
- **Herd strip:** pens with species, head, average weight, age, health band and a gate badge; selecting a pen opens the outlet card. Source from herd observations and `culls` (`observe-views.ts:1554-1587`).
- **Outlet comparison card:** two columns - processor (slot availability, species price, transport limit, receivable date) and auction (expected bid range, commission, yardage, shrink, cash today). Each column shows net estimate and what is settled vs estimated; the spread between expected bid and gavel is explicit.
- **Processor queue:** slots by day with remaining capacity, your bookings and pickups with status; a full day is disabled with "full" and the next open day named.
- **Auction sheet:** pen offered, reserve, seeded bids as a range, final gavel, fees and net; `AUCTION_UNSOLD` keeps the pen and shows the next auction day.
- **Movement certificate drawer:** certificate id, origin, destination, standstill and any missing item, linked from the pen badge.
- **Settlement tray:** separate "cash today" from "coming on day N" lanes; auction cash, processor receivables, pickups cleared and product sales each with a receipt; a row clears into cash on its date and says so.
- **Weight advice card:** labelled "advisory" with a named reason, never a price and never a gate bypass.
- **Bounded head stepper:** 1 to pen head, default all sale-ready, with the transport welfare limit shown and enforced.
- **Review stage:** both nets, gate status, transport limit and pickup/auction day on one screen, marked estimate or settled; Back keeps the pen and head.
- **Exit recap:** head and net by outlet, blocked sales with reasons, missed pickups and NAV without double counting; extend `season-recap.ts:210-213`.
- **Empty state:** "No animals ready for sale. The herd strip shows pens; a pen becomes sale-ready when its age or cull condition is met."

## Data and server needs

- Type the `auctions`/`culls` slices in `protocol.ts:1520-1522` instead of `unknown`, and add sale-ready head, gate days, weight/age and species.
- Publish processor capacity by day, booking status and pickup dates; publish expected bid range separately from the settled gavel and reserve.
- Publish all fee lines per outlet (commission, yardage, shrink, hauling) and the receivable date, using the `settlementEstimate` pattern at `market-desk.tsx:246-264` and `ReceivableView` at `desk-views.ts:19-21`.
- Publish the same gate flags (withdrawal, quarantine, standstill, certificate, deadstock) on every outlet row; the shared shape is in `herd-plan.ts:855-880`.
- Publish a movement-certificate record per pen (origin, destination, standstill, missing items) for the drawer; today no such projection exists in `programs-desk.tsx`.
- Extend `PreviewResult.details` with both nets, gates, transport limit and day; `preview-details.ts:4-8` caps keys/depth and strips `seed`.
- Keep processor capacity/slots, species pricing, auction bids/reserve/fees, sale gates, welfare limits, weight advice, pickup settlement, receivables, product lots and NAV engine-owned (`src/farmbench/engine/market-system.ts`, `src/farmbench/engine/livestock-processing.ts`, `src/farmbench/engine/market-advice.ts`). Tomorrow's auction bid stays unavailable, never a UI estimate.
- Redaction: no seed/model/operator token in previews; buyer IDs name-first.

## Accessibility

- Keyboard: Market desk -> pen -> outlet card -> confirm; focus trapped (`action-dialog.tsx:166`) and restored; dirty Escape (`:262-271`).
- No colour-only gate status: badge, icon and word with days remaining.
- Units everywhere: head, kg, lb secondary, $/head, $/cwt, dates written out, tabular figures.
- The outlet comparison has a table view; charts have text summaries (pattern in `dairy-plan.ts:33-40`).
- Reduced motion turns off gavel/count-up effects; values appear final (`juice.ts:5-15`).
- 8th-grade copy; withdrawal, standstill, yardage, shrink, cull and receivable explained on first use.
- At 360 px the comparison stacks processor over auction with no horizontal overflow and 44 px pen/stepper/day targets.
- Axe serious/critical clean; each gate badge's accessible name includes days remaining and table headers match cells.

## Player mental model and learnability

- **Prerequisites:** animals have value and condition; selling takes time; buyers pay less for worse quality; some animals must not be sold yet.
- **Likely misconception:** a layer can be sold at cull-cow price, or the processor always pays more. The comparison shows species-specific price and net after fees on both sides, and the gate badge explains the clock; the receipt is the correction.
- **First success:** selling one pen at auction and reading the gavel and fees.
- **Teaching order:** read a pen -> auction sale -> compare processor -> a withdrawal block -> weight advice -> a second cycle.
- **Safe practice:** practice mode with a small cull pen; every outlet has a preview; a blocked sale is non-destructive.

## Usability risks

- **Pen routed to the wrong outlet** - prevention: comparison names species, head, weight and both nets before confirm; recovery: receipt shows where it went.
- **Withdrawal missed** - prevention: clock on pen badge and outlet card; recovery: block card names treatment and days.
- **Processor receivable read as cash** - prevention: separate "coming" lane with a date; recovery: tray clears it when posted.
- **Auction bid read as the net** - prevention: gavel receipt itemizes commission, yardage and shrink; recovery: comparison's net explained.
- **Processor day disabled with no reason** - prevention: full day shows "full" and next open day on the chip; recovery: auction alternative one tap away.
- **Trust risk: expected bid mixed with settled gavel** - prevention: label estimate vs settled in both columns; recovery: receipt restates the settled net.

## Emotional experience and pacing

- **Before:** the practical calm of knowing your stock.
- **During:** tension at the gavel and satisfaction at a clean processor booking; decision surface at level 1 (`juice.ts:11-15`).
- **After:** relief when a pen leaves well; a frown when a gate blocks the plan.
- **Peak and ending:** the first pen that clearly sells better at one outlet is the peak; the season exit recap is the ending. Remove wastefulness: every head has a reason for its route.

## Juice and feedback moments

- **Gavel falls** (level 2): auction sheet settles the final bid and net counts; reduced motion: final numbers; sound: a short gavel knock, opt-in.
- **Processor pickup booked** (level 1): slot row fills and date locks; reduced motion: static row; sound: none.
- **Receivable collected** (level 2): tray row clears into cash; reduced motion: static cleared row; sound: soft coin, opt-in.
- **Withdrawal cleared** (level 3, earned): gate badge opens with a "sale-ready" mark; reduced motion: static badge; sound: quiet chime, opt-in.

## Open questions

- Should the player see seeded auction bids before the gavel, or only the range?
- Is weight advice better as a number, a band or a named reason?
- Does the processor-vs-auction comparison teach better on the first pen or after a loss?

## Acceptance criteria

- [ ] A student can route a pen without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] Every pen shows withdrawal, quarantine and standstill clocks with days remaining.
- [ ] The comparison shows species-specific price and full fee breakdown with cash-today vs receivable.
- [ ] Processor slot capacity is finite and visible; a full day offers a next-day alternative.
- [ ] The same gate blocks the same pen across every outlet and a blocked sale consumes nothing.
- [ ] Weight advice is labelled advisory and cannot create a price or bypass a gate.
- [ ] Auction gavel, fees and net appear on one receipt; receivables clear once on their date.
- [ ] The exit recap counts head and net by outlet and shows NAV without double counting.
- [ ] No raw tool name, JSON, gate code or auction code appears on the card/receipt.
- [ ] Head is bounded, unit-labelled, defaulted and capped by the welfare limit.
- [ ] A full processor day is disabled with "full" and the next open day named.
- [ ] The review shows both nets, gates and day before commitment, ending in an in-dialog receipt.
- [ ] At 360 px the comparison has no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Processor capacity, slot scheduling, species pricing, auction bids, reserve, commission, yardage and shrink are engine authority (`src/farmbench/engine/market-system.ts`).
- Sale gates (withdrawal, quarantine, standstill, certificate, deadstock) and welfare limits are shared engine rules.
- Weight-class advice and market timing come from engine market state (`src/farmbench/engine/market-advice.ts`); it is advisory only.
- Pickup settlement, receivables, product lots and NAV valuation are engine settlement. Any unpublished value (tomorrow's bid) keeps an honest unavailable state. No engine, scoring or catalog change is proposed.
