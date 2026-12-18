# Elevator settlement ticket - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the haul-and-settle wizard previews an estimate ticket with handling and a drying offer, warns on bin mixing, and shows destination capacity, while the engine returns a structured settlement ticket with its lines and reconciles it against posted cash (failing closed on variance); but the dashboard still collapses the final ticket to at most five generic patterns, shows no dockage in bushels, and does not disable Settle when the desk's advisory reconciliation says mismatch.

## What the prompt asks for

- The settlement ticket as centerpiece: every line item readable and adding up.
- Inspection defects visible - moisture, damage, foreign material, test weight - each with its dockage.
- A warning before bin-mixing lots of different quality, showing how mixing changes the ticket.
- A guarantee that the displayed grade, discounts and total agree with what is posted to cash.
- Teaching the player to improve a lot before hauling: dry it, clean it, or keep lots separate.
- Guided Farm: the Elevator card, a Haul and settle flow, the Settlement ticket panel and a bin-mixing warning dialog.
- Manual: the elevator settlement form, the inspection readout and the lot quality table.
- AI cockpit: the model's haul, settle and recompute calls with the ticket lines it expected and what posted.
- Specific controls: a lot picker with quality summary, a truck picker with capacity and availability, a day picker bounded to open slots, and a split quantity bounded to the lot with a unit chip and whole-bushel steps.
- Warnings for moisture, foreign material and a ticket total that does not match the posted amount; an expandable dockage math line.
- An in-dialog receipt with "Book another haul"; the pre-haul estimate ranged and labelled until inspection settles it.
- Accessibility: a semantic ticket table with a text summary, text grade labels, dockage in percent and bushels, tabular numbers, reduced motion, a complete keyboard path, 360 px labelled rows with a sticky total, 44 px Settle and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot quality visible before booking | yes | yes | yes | The saleable-lots quality detail shows grade, moisture and an expandable inspection panel (`market-depth.tsx:124-165`, `:376-408`); the haul wizard lot rows repeat grade and moisture (`haul-settle-wizard.tsx:160-186`). |
| Inspection reveals defects and changes the grade | partial | partial | partial | Gauges read lot fields before hauling (`lot-quality.ts:277-336`); the engine runs the defect reveal and grade resolution at settlement (`logistics.ts:1727-1753`), but the desk ticket digest shows only five generic patterns (`settlement-desk.tsx:60-66`, `:115-144`). |
| Bin-mixing warning before the load is combined | partial | partial | no | `mixingWarning` fires only when `binMixingDockagePct` is already positive, i.e. after mixing (`lot-quality.ts:264-267`; shown at `market-depth.tsx:135-137` and `haul-settle-wizard.tsx:129-131`); there is no pre-mix split dialog or lower-grade price projection. |
| Every ticket line labelled and summing to the total | partial | partial | partial | The engine returns `settlementTicket` and `ticketLines` built from quantity, price, premium, shrink, drying, grade discount, cracked dockage, inspection dockage and queue cost (`logistics.ts:1990-2002`, `:2159-2162`); the desk recognizes only quantity, price, basis, discount and net and counts the rest as missing (`settlement-desk.tsx:60-66`, `:143`, `:302-305`). |
| Ticket total equals the amount posted to cash or receivables | partial | partial | partial | The desk shows ticket net, posted, difference and posted-to with a mismatch warning (`settlement-desk.tsx:578-626`, `ticket-reconcile.ts:41-66`), and the engine refuses settlement on variance (`logistics.ts:2003-2026`); Settle stays enabled because quick actions are gated only by availability (`settlement-desk.tsx:632-652`). |
| Drying or cleaning offers a cost and expected improvement | partial | partial | no | The estimate offers "Dry first: the ticket docks X for moisture" (`haul-plan.ts:66-70`, `haul-settle-wizard.tsx:126-128`); no cost, time or expected post-drying grade, and no cleaning offer. |
| A rejected load stays with the player, reason and next step | partial | partial | partial | Engine refusals are returned before the lot moves (`logistics.ts:1795-1808`); the outcome banner shows the plain sentence plus the raw code and detail rows (`outcome-banner.tsx:451-462`, `:596-615`), and plain-language copy exists (`language.ts:299-303`). |
| Dockage lines show percentage and bushels | partial | partial | no | The engine ticket carries `shrinkQuantityBu`, grade discount cents and dockage cents (`logistics.ts:1990-2002`); the desk shows percentages only from lot gauges, several on a display scale (`market-depth.tsx:376-408`, `lot-quality.ts:290-335`), and no UI ticket line shows bushels. |
| Pre-haul estimate labelled and ranged, final ticket distinct | partial | partial | no | The estimate ticket footer reads "estimate - not a promise" (`game-flows.tsx:104-137`) but carries no range; the final receipt uses the same `ToolReceipt` component without a settled treatment (`settlement-desk.tsx:565-577`). |
| In-dialog receipt with "Book another haul" | no | no | no | The haul wizard closes after confirm (`haul-settle-wizard.tsx:81-95`) and `ChoreWizard` has no receipt stage; the generic action receipt says "Do another" (`action-dialog.tsx:1127-1131`). |
| Split lots before hauling | no | partial | no | No split action in the wizard; `split` appears only as a generic inventory tool, not in the haul flow. |
| Empty state | yes | n/a | n/a | "No saleable lots in storage." (`haul-settle-wizard.tsx:155-158`); queue and receipt boards have their own empty lines (`settlement-desk.tsx:418-419`, `market-depth.tsx:871-874`). |
| Keyboard, 360 px and axe | partial | partial | no | Queue rows and lot buttons are keyboard reachable (`settlement-desk.tsx:452-484`, `haul-settle-wizard.tsx:161-184`); no 360 px test and no axe test in `src/_astro/tests`. |

## Gaps

- The UI ticket is still a five-pattern digest, not a ticket: moisture shrink, grade discount, foreign-material dockage, drying and handling can all fall outside `LINES` and are simply counted as missing (`settlement-desk.tsx:60-66`, `:143`, `:302-305`). The engine now publishes the full itemized ticket (`logistics.ts:1990-2002`, `:2159-2162`), but the persisted receipt keeps only the posted net (`logistics.ts:2027-2034`, `market-depth.tsx:851-926`), so the lines are lost after the dialog closes.
- Dockage is never shown as both a percentage and bushels on a player surface, and the inspection gauges are pre-haul lot readings, not the elevator's defect results (`market-depth.tsx:376-408`).
- The bin-mixing warning is post hoc: it reads a dockage already persisted on the lot (`lot-quality.ts:264-267`), so it cannot stop the player from combining a grade A and grade C load or show the lower-grade price first.
- The desk reconciliation is advisory. Settle is a quick-action button with no link to the mismatch state (`settlement-desk.tsx:578-626`, `:632-652`), so a mismatched persisted ticket can still be settled from the desk.
- The pre-haul estimate is `quantity x net quote minus handling` (`haul-plan.ts:37-76`). It omits freight and queue cost even though the destination board publishes both (`destination-board.tsx:124-138`, `protocol.ts:1292-1304`), and it is a single number, not a range. The ranked buyer matrix exists as a curated action (`action-catalog.ts:1164-1169`, `get_elevator_matrix`, `logistics.ts:795-797`) opened from the Rank buyers button (`destination-board.tsx:173-185`), not embedded in the ticket.
- The drying offer has no cost, time or expected improvement, and there is no cleaning path, so the "improve the lot first" lesson cannot be acted on (`haul-plan.ts:66-70`).
- There is no split-lot action in the haul flow and no pre-haul grade projection if lots are combined.
- The haul wizard has no receipt stage; after confirm the player is dropped out of the wizard (`haul-settle-wizard.tsx:81-95`).
- The `inspect` field is offered as "Inspect the load first" (`action-fields.ts:725-728`) but the settlement result always lists `inspect` in `ignoredArgs` (`logistics.ts:2108-2113`), even though it is what surfaces the defect detail (`logistics.ts:2143-2151`). The copy contradicts itself.
- Delivery queue rows show raw booking ids and raw status words (`settlement-desk.tsx:452-503`), and the estimate ticket subtitle prints the raw lot id (`haul-settle-wizard.tsx:120`).

## Proposed UX

- **Elevator card** (Settlement desk): open slots, queue, today's bids and a "settle due tickets" badge. One sentence summary at the top.
- **Haul and settle flow**: lot step with a quality summary and the bin-mixing projection; delivery step with a truck picker showing capacity and availability, and a day picker bounded to open slots; a pre-haul estimate ticket with a range, drying and cleaning offers with cost and expected grade, freight and queue cost, all marked "(estimate)".
- **Settlement ticket panel**: a semantic table with one labelled row per item - gross, each defect dockage (percent and bushels), grade discount, moisture shrink, handling, net - a large total, and a text summary sentence. Each dockage row expands to "2% moisture over standard × 1.2% shrink × 500 bu = X bu deducted".
- **Bin-mixing dialog** before combining: "Mixing grade A and grade C prices the whole load at grade C. Split instead?" with both prices and a Split action.
- **Receipt stage** in the same dialog: posted amount, cash or receivable, ticket number and the summary sentence, with "Book another haul".
- **Mismatch state**: when ticket total and posted amount differ, Settle is disabled, both numbers are shown side by side, and "Request review" is the only path.
- Primary flow: read lot quality → book and haul → watch inspection → read the itemized ticket → settle or fix.

## Data and server needs

- The final ticket as structured lines already exists in the tool result (`settlementTicket`, `ticketLines`, `logistics.ts:2160-2162`); persist those lines with the receipt instead of only `netCents` (`logistics.ts:2027-2034`) so the desk can render them later.
- Defect results from the elevator's incoming inspection rather than only the pre-haul lot gauges (`logistics.ts:1727-1753` runs inspection at settlement); the result already carries `inspectionDefect` when revealed (`:2143-2151`).
- A pre-mix grade projection and a split action for the haul flow.
- Drying and cleaning cost, time and expected post-treatment grade from the engine.
- Freight and queue cost in the haul estimate, using the published `freightCentsPerKm` and `queueCostCentsPerHour` (`protocol.ts:1301-1303`).
- Ticket total and posted amount as one typed reconciliation on the selected ticket, so the Settle action can be disabled by state.
- The ticket number, buyer, truck and lot names for the header, with ids confined to a disclosure.

## Accessibility

- The ticket is a semantic table with a text summary ("You delivered 500 bu, lost 12 bu to moisture, grade 2 discount 8 cents/bu, net $...").
- Grades use text labels; dockage shows both percent and bushels; numbers align in tabular columns.
- Dockage rows expand with Enter, "Show math" is reachable without a pointer, and Escape closes the bin-mixing warning with focus back on the haul button.
- At 360 px each line is one labelled row (label, amount, unit) and the total stays in a sticky summary; Settle is a 44 px target.
- Reduced motion disables scale-house animations and keeps the values.
- Axe-clean inspection panel and ticket, with each dockage row's accessible name including its percentage and bushels.

## Player mental model and learnability

- **Prerequisites:** the player has harvested a lot and can read moisture and quantity on a lot card.
- **Likely misconception:** the posted bid is what you get. Inspection defects and moisture shrink deduct from it line by line.
- **First success:** haul one load, watch inspection assign a grade, and read a ticket whose lines sum to its total.
- **Teaching order:** lot quality, booking a haul, inspection and grade, dockage lines, settling the ticket, drying or cleaning before hauling.
- **Safe practice:** a simple first ticket with only moisture and grade, and "Show math" on any line before Settle.

## Usability risks

- **Bin-mixing lots of different quality** - prevention: the pre-mix warning states that the whole load prices at the lower grade; recovery: Split or Continue at the lower grade with the number shown.
- **Not drying before hauling** - prevention: "Moisture 16.8% - drying recommended" with the cost; recovery: dry first with cost and time, or accept the repriced ticket.
- **Assuming the ticket total equals posted cash** - prevention: the total and posted amount shown together; recovery: a mismatch locks settlement with Request review and both numbers side by side.
- **Reading grade discounts as arbitrary** - prevention: expandable math on each line; recovery: the explanation stays on the ticket.
- **A missing defect read as zero dockage** - prevention: an uninspected defect shows "not tested", never 0% or a full gauge; recovery: the inspection panel lists what is pending before Settle.
- **Estimate dressed as settled** - prevention: the pre-haul ticket is labelled and ranged, and only the final ticket is unlabelled and posted.
- **A mismatch silently settled** - prevention: Settle is disabled while the numbers differ; recovery: the flagged receipt with Request review.

## Emotional experience and pacing

- **Before:** anticipation - the scale house is the moment of truth.
- **During:** focused attention on the probe and the grader.
- **After:** satisfaction when the math is honest; fair frustration when a defect costs money but is explained.
- **Peak and ending:** the ticket printing is the peak; settling it is the ending. Every line adds up, so suspicion is removed.

## Juice and feedback moments

- **Inspection probe** (level 2): each defect gauge fills in turn with its grade implication; reduced motion: static gauges; sound: none.
- **Ticket prints** (level 3): line items stamp down in order and the total counts; reduced motion: full ticket; sound: an opt-in dot-matrix print.
- **Bin-mixing warning** (level 1): two grade chips collide and the warning shows the lower-grade price; reduced motion: static chips; sound: none.
- **Mismatch flag** (level 2): the two numbers highlight side by side on a locked settlement; reduced motion: same; sound: none.

## Open questions

- Do students learn dockage better from the ticket or from the pre-haul estimate?
- Is a grade letter or a defect list more motivating before hauling?
- How much of the ticket should be visible before settling versus after?

## Acceptance criteria

- [ ] Lot quality is visible before a haul is booked.
- [ ] Inspection reveals defects and changes the grade used at the elevator.
- [ ] Bin-mixing is warned about before the load is combined, with the grade consequence and a Split action.
- [ ] Every ticket line is labelled and the lines sum to the total.
- [ ] The ticket total equals the amount posted to cash or receivables, and Settle is disabled while they differ.
- [ ] Drying or cleaning shows a cost and an expected improvement before the choice.
- [ ] A rejected load stays with the player, with the reason and a next step.
- [ ] No raw elevator id, ticket id or JSON appears on the ticket; the header shows buyer, truck and lot names.
- [ ] Every dockage line shows its percentage and bushels with units.
- [ ] The pre-haul estimate is labelled and ranged, and the settled ticket is visually distinct.
- [ ] Settling ends on an in-dialog receipt with "Book another haul".
- [ ] A test names the reconciliation: ticket total equals posted cash or receivable.
- [ ] The ticket is a semantic table, axe-clean, with no horizontal overflow at 360 px and its total visible without scrolling.

## Core dependencies (out of scope)

- Grading standards, dockage tables, moisture shrink, drying physics and handling fees are engine and catalog calibration.
- Elevator capacity and queue behaviour belong to the logistics system.
- The exact numeric bases are engine truth; the UI's job is to display and reconcile them.
