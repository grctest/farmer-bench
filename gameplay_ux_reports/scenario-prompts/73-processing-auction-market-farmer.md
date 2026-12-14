# Processing and auction market - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/73-processing-auction-market-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - processor deliveries book finite slots and auction sales settle commission, yardage, shrink and reserve in the engine, and the animal actions are on the Animals desk, but there is no Sale line header, outlet comparison, movement drawer or settlement tray, and the livestock auction and cull data appears only as raw engine slices on the Market desk.

## What the prompt asks for

- **See what is ready:** sale-ready head, withdrawal, quarantine and standstill clocks, remaining processor capacity, transport welfare limits and weight-class timing before committing stock.
- **Choose the outlet on net:** processor slots versus auctions after commission, yardage and shrink, with species-appropriate pricing and no layer sold for cull-cow money.
- **Respect every gate:** the same sale gates across auction, processor delivery, cull, on-farm processing and product sale, with clear rejection and rollback.
- **Weight the decision:** weight advice that informs timing, clearly labelled advisory, and never invents a price or bypasses a gate.
- **Settle once:** auction cash, processor receivables, pickup settlement, inventory lots and fees each post exactly once, and NAV counts surviving herds, inventory and receivables without double counting.
- **Repeat the discipline:** a second sale cycle in the same season, and a clear view of how misrouting, blocked sales or missed pickups change net cash.
- **Screens:** Sale line header, herd strip, outlet comparison card, processor queue, auction sheet, movement certificate drawer, settlement tray, exit recap, empty state.
- **Warnings:** withdrawal, quarantine, arrival standstill, processor slot full, pickup at risk, auction unsold, weight outside the accepted band.
- **Never hide** the fee breakdown, the receivable delay, the gap between expected bid and gavel, or a gate that blocks one outlet but not another.
- **Accessibility:** keyboard path, icon plus word for gate status, units in head/kg/$/head/$/cwt with dates written out, table view, reduced motion, plain explanations of withdrawal, standstill, yardage, shrink, cull and receivable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sale line header with gate clocks and slots | no | partial | partial | No header; gate refusals carry days remaining (`registry-livestock-depth.ts:540-570`); raw slices only |
| Herd strip with species, head, weight, gate badge | partial | partial | partial | Herd board (`animals-desk.tsx:930-997`); no gate badge |
| Outlet comparison with net estimates | no | partial | partial | Auction bids and fees (`livestock-processing.ts:465-560`, `:677-760`); processor acceptance (`:964-1010`); separate generic actions (`action-catalog.ts:790-820`) |
| Send to processor with finite slots | no | yes | partial | Slot ledger and capacity (`livestock-processing.ts:52-260`, `:806-877`); `send_to_processing` (`markets.ts:1390-1450`, `:1928`) |
| Auction with commission, yardage, shrink, reserve | no | partial | partial | `auctionSale` (`livestock-processing.ts:677-760`); `manage_livestock action=auction` (`registry-livestock-depth.ts:188`, `:341`, `:783`) |
| Cull outlet | partial | partial | partial | `cull` verb (`action-catalog.ts:813-820`); quote in Sell tab (`animals-desk.tsx:730-744`); raw `Culls` slice (`market-desk.tsx:725`) |
| Process on farm into product lots | partial | partial | partial | Processing desk (`processing-desk.tsx:134-303`); batch wizard (`processing-batch-wizard.tsx:13-200`) |
| Settlement tray and receivable | no | partial | partial | Receivable posts to the ledger (`registry-livestock-sales.ts:1449-1550`); `FinanceView` lacks receivables (`protocol.ts:629-634`); `SettlementTicketBoard` exists but only inside marketing (`market-depth.tsx:588`) |
| Movement certificate drawer | no | partial | partial | `issueMovementCertificate` (`livestock-movements.ts:253-320`); herd `standstill` observation (`observe.ts:1338-1341`); no drawer |
| Weight advice, labelled advisory | no | partial | no | `manage_markets action=weight` (`market-rhythm.ts:173-240`), cattle and hogs only |
| Exit recap with blocked sales and NAV | no | no | no | Generic `SeasonRecap` (`season-recap.tsx:50`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- **No Sale line header.** Nothing gathers ready head, gate clocks, processor capacity left, the next auction day and at-risk pickups. The facts exist (`processorCapacityForState`, `livestock-processing.ts:146-260`; gate `registry-livestock-depth.ts:540-570`) but no frontend module reads them.
- **The outlet comparison is absent.** Processor and auction are separate generic dialogs (`action-catalog.ts:790-820`), so the player cannot see both nets before routing a pen. Auction fees are a real schedule (`auctionFeeSchedule`, `livestock-processing.ts:540-560`) and the processor path applies a late-sale haircut (`:439-460`), but neither appears side by side.
- **Livestock auctions are not in the `auctions` slice.** `sales.auctions` carries machine and land auction lots only (`observe-views.ts:1040-1110`), so the Market desk's "Auctions" row is not about livestock at all; livestock auction results appear only in the journal and tool result.
- **The cull, auction and disposal slices are untyped.** `protocol.ts:806-810` declares them `unknown`, and `EngineSlice` renders them as at most twelve flattened facts (`market-depth.tsx:594-638`), with no labels, units or next action.
- **No movement certificate drawer.** The standstill and certificate exist (`livestock-movements.ts:253-320`; `observe.ts:1338-1341`) but the herd page never shows them; a blocked move is a code.
- **The receivable is invisible.** The processor pickup books a receivable collected on the pickup day (`markets.ts:1395`; `registry-livestock-sales.ts:1449-1550`), but `FinanceView` carries only cash, debt, operating line and NAV (`protocol.ts:629-634`). The NAV includes it; the player cannot see it.
- **No settlement tray for livestock.** `SettlementTicketBoard` exists (`market-depth.tsx:397-458`) but is mounted only inside `MarketingSignals` (`:588`), not after a livestock sale.
- **No processor queue.** Slots by day with remaining capacity and the player's bookings (`livestock-processing.ts:806-877`) are visible only through refusals.
- **Weight advice is hidden.** `manage_markets action=weight` (`market-rhythm.ts:173-240`) is not in any desk filter and has no advisory label in the UI.
- **Gate parity is asserted in the engine but not shown.** The same gate blocks the same pen across outlets, yet the UI never displays the flags on each outlet card, so a blocked outlet looks arbitrary.
- **Glossary covers cull and biosecurity** (`glossary.ts:178-190`) but not yardage, shrink, receivable or the auction gavel.

## Proposed UX

- **Sale line header on the Market desk** (and a compact version on the Animals desk): head ready by species, gate chips (withdrawal, quarantine, standstill) with days left, processor slots left today, next auction day, cash and "coming" receivables.
- **Herd strip:** pens as rows with species glyph, head, average weight, age, health band and a gate badge; selecting a pen opens the outlet card.
- **Outlet comparison card:** two columns - Processor (slots left, species price, transport welfare limit, receivable date, late-sale haircut if past the window) and Auction (expected bid range, commission, yardage, shrink, cash today) - each with a net estimate, an estimate/settled tag per line, and the same gate flags on both.
- **Processor queue:** slots by day with remaining capacity, your bookings and pickups with status.
- **Auction sheet:** pen offered, reserve, seeded bids revealed only after the gavel, final bid, fees and net.
- **Movement certificate drawer:** certificate id, origin, destination, standstill days and any missing item, linked from the gate badge.
- **Settlement tray:** auction cash, processor receivables, cleared pickups and product sales, each with its receipt and a cleared or scheduled state.
- **Weight advice card:** the advisory band and reason with the words "advice, not a price", never a number that looks settled.
- **Primary flow:** Market desk -> pen -> outlet comparison -> confirm -> receipt with net and herd reduced -> the certificate row records -> the settlement tray shows the receivable on its date -> the second cycle reuses the same discipline.
- Empty state: "No animals ready for sale. The herd strip shows pens; a pen becomes sale-ready when its age or cull condition is met."

## Data and server needs

- Type the `culls`, `auctions` and `disposal` slices in `SalesDeskView` (`protocol.ts:806-810`) instead of `unknown`, starting with the existing observations (`observe.ts:1950-2012`; `observe-views.ts:1112-1186`).
- Add a livestock-auction result slice (pen, head, reserve, winning bid, gross, commission, yardage, shrink, net, buyer) from `auctionSale` (`livestock-processing.ts:677-760`); today `sales.auctions` is machine and land only.
- Project the processor slot plan (`processorDeliverySlots`, `:806-877`) and booked head into the processing action preview.
- Add `receivablesCents` and scheduled pickup rows to `FinanceView` (`protocol.ts:629-634`) or a settlement slice, so the receivable is visible before it clears.
- Carry the standstill, quarantine, withdrawal and certificate flags together in the outlet preview so every column can show them (`registry-livestock-depth.ts:540-570` already returns them for one outlet).
- Expose the weight-class advice (`market-rhythm.ts:173-240`) with an `advisory: true` label.
- Ensure NAV breakdowns count herds, inventory lots and receivables once (`observability.ts:1413` shows the receivables line exists server-side).

## Accessibility

- Keyboard: Market desk -> pen -> outlet card -> confirm; focus trapped and restored (`action-dialog.tsx:64`).
- No colour-only gate status: badge, icon and word with days remaining.
- Units everywhere: head, kg, lb as secondary, $/head, $/cwt, and dates written out; tabular figures.
- The outlet comparison has a table view and a text summary; charts have text equivalents.
- Reduced motion turns off gavel and count-up effects; values appear final.
- Copy: 8th-grade; withdrawal, standstill, yardage, shrink, cull and receivable explained on first use.

## Player mental model and learnability

- **Prerequisites:** animals have value and condition; selling takes time; a buyer pays less when quality is worse; some animals must not be sold yet.
- **Likely misconception:** that a layer can be sold at cull-cow price, or that the processor always pays more. The comparison card must show species-specific price and net after fees on both sides, and the gate badge must explain the clock; the settlement receipt is the correction.
- **First success:** selling one pen at auction and reading the gavel and fees.
- **Teaching order:** read a pen -> auction sale -> compare processor -> a withdrawal block -> weight advice -> a second cycle.
- **Safe practice:** practice mode with a small cull pen; every outlet has a preview; a blocked sale is non-destructive.

## Usability risks

- **A pen is routed to the wrong outlet** - prevention: the comparison names species, head, weight and both nets before confirm; recovery: the receipt shows where it went.
- **A withdrawal is missed** - prevention: the clock is on the pen badge and the outlet card; recovery: the block card names the treatment and days.
- **The processor receivable is read as cash** - prevention: it sits in a separate "coming" lane with a date; recovery: the tray clears it when posted.
- **Trust risk: the auction bid is read as the net** - prevention: the gavel receipt itemizes commission, yardage and shrink; recovery: the comparison explains the net.

## Emotional experience and pacing

- **Before:** the practical calm of knowing your stock.
- **During:** the tension of the gavel and the satisfaction of a clean processor booking.
- **After:** relief when a pen leaves well; a frown when a gate blocks the plan.
- **Peak and ending:** the first pen that clearly sells better at the processor than at auction (or the reverse) is the peak; the season exit recap is the ending. Remove wastefulness: every head has a reason for its route.

## Juice and feedback moments

- **Gavel falls** (level 2): the auction sheet settles the final bid and the net counts; reduced motion: final numbers; sound: a short gavel knock, opt-in.
- **Processor pickup booked** (level 1): the slot row fills and the pickup date locks; reduced motion: static row; sound: none.
- **Receivable collected** (level 2): the tray row clears into cash; reduced motion: static cleared row; sound: a soft coin, opt-in.
- **Withdrawal cleared** (level 3, milestone): the gate badge opens with a short "sale-ready" mark on the pen; reduced motion: static badge; sound: a quiet chime, opt-in.

## Open questions

- Should the player ever see the seeded auction bids before the gavel, or only the range?
- Is weight advice better as a number, a band, or a named reason?
- Does the processor-versus-auction comparison teach better on the first pen or after a loss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every pen shows withdrawal, quarantine and standstill clocks with days remaining.
- [ ] The outlet comparison shows species-specific price and the full fee breakdown for processor and auction, with cash today versus receivable.
- [ ] Processor slot capacity is finite and visible, and a full day offers a next-day alternative.
- [ ] The same gate blocks the same pen across every outlet, and a blocked sale consumes nothing.
- [ ] Weight advice is labelled advisory and cannot create a price or bypass a gate.
- [ ] Auction gavel, fees and net appear on one receipt, and processor receivables clear once on their date.
- [ ] The exit recap counts head and net by outlet and shows NAV without double counting herds, lots and receivables.

## Core dependencies (out of scope)

- Processor capacity, slot scheduling, species pricing, auction bids, reserve, commission, yardage and shrink are engine authority (`livestock-processing.ts:44-260`, `:529-760`); the UI displays their results.
- Sale gates (withdrawal, quarantine, standstill, certificate, deadstock) and welfare limits are engine rules shared across outlets (`livestock-sale-gate.ts`; `livestock-movements.ts:253-320`).
- Weight-class advice and market timing come from engine market state (`market-rhythm.ts:173-240`); it is advisory only.
- Pickup settlement, receivables, product lots and NAV valuation are engine settlement (`registry-livestock-sales.ts:1449-1550`; `observability.ts:1413`).
- Any value the engine does not publish (for example tomorrow's auction bid) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - **No Sale line header.** Nothing gathers ready head, gate clocks, processor capacity left, the next auction day and at-risk pickups. The facts exist (`processorCapacityForState`, `livestock-processing.ts:146-260`; gate `registry-livestock-depth.ts:540-570`) but no frontend module reads them.
  - **The outlet comparison is absent.** Processor and auction are separate generic dialogs (`action-catalog.ts:790-820`), so the player cannot see both nets before routing a pen. Auction fees are a real schedule (`auctionFeeSchedule`, `livestock-processing.ts:540-560`) and the processor path applies a late-sale haircut (`:439-460`), but neither appears side by side.
  - **Livestock auctions are not in the `auctions` slice.** `sales.auctions` carries machine and land auction lots only (`observe-views.ts:1040-1110`), so the Market desk's "Auctions" row is not about livestock at all; livestock auction results appear only in the journal and tool result.
  - **The cull, auction and disposal slices are untyped.** `protocol.ts:806-810` declares them `unknown`, and `EngineSlice` renders them as at most twelve flattened facts (`market-depth.tsx:594-638`), with no labels, units or next action.
  - **No movement certificate drawer.** The standstill and certificate exist (`livestock-movements.ts:253-320`; `observe.ts:1338-1341`) but the herd page never shows them; a blocked move is a code.
  - **The receivable is invisible.** The processor pickup books a receivable collected on the pickup day (`markets.ts:1395`; `registry-livestock-sales.ts:1449-1550`), but `FinanceView` carries only cash, debt, operating line and NAV (`protocol.ts:629-634`). The NAV includes it; the player cannot see it.
  - **No settlement tray for livestock.** `SettlementTicketBoard` exists (`market-depth.tsx:397-458`) but is mounted only inside `MarketingSignals` (`:588`), not after a livestock sale.
  - **No processor queue.** Slots by day with remaining capacity and the player's bookings (`livestock-processing.ts:806-877`) are visible only through refusals.
  - **Weight advice is hidden.** `manage_markets action=weight` (`market-rhythm.ts:173-240`) is not in any desk filter and has no advisory label in the UI.
  - **Gate parity is asserted in the engine but not shown.** The same gate blocks the same pen across outlets, yet the UI never displays the flags on each outlet card, so a blocked outlet looks arbitrary.
  - **Glossary covers cull and biosecurity** (`glossary.ts:178-190`) but not yardage, shrink, receivable or the auction gavel.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
