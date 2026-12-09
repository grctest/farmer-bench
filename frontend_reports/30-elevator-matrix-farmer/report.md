# The elevator-matrix farmer

## Verdict
**Playable with manual fallback.** Lots now appear in the Records directory and become pickers, so hauling and settlement can target a specific lot instead of auto-picking the first one. The matrix, delivery capacity, queue and ticket economics are still prose-only, the destination is free text, and the logistics tools are generic More Tools entries whose Guided dialogs expose no fields. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read the elevator matrix, storage status, field state and inventory; inspect each lot's moisture, grade and quantity.
- Rank buyers by net revenue after basis, premium, moisture shrink, drying and freight, accounting for queue and shared receiving capacity.
- Book a delivery slot, haul the load to the chosen elevator, and accept the queue wait.
- Settle the ticket, absorbing grade discounts, dockage and defects, or reject a bad destination before hauling.
- Protect standing from missed windows, repeat a second load, and reconcile freight, penalties and cash.

## Required actions
- Orientation: `get_elevator_matrix`, `get_storage_status`, `get_field_status`, `get_inventory`, `get_profit_levers`.
- Booking and hauling: `schedule_delivery`, `haul_load` (or `sell_spot` with `scheduleHaul`).
- Settlement: `settle_elevator`, `sell_spot`.
- Standing: `get_market_standing`, `get_reputation`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Elevator matrix | More tools read | Partial - product/lot pickers; destination text | Generic run only | No ranked table or net price per buyer |
| Storage / inventory | Check inventory chore | Yes - read tools; Holdings aggregates lots | Generic run only | No lot moisture/grade table |
| Schedule delivery | More tools specialist; no fields | Yes - destination, bushels, delivery day | Generic run only | No capacity calendar, queue preview or destination picker |
| Haul load | More tools specialist; no fields | Partial - field and lot pickers, bushels | Generic run only | No queue or destination preview |
| Settle elevator | More tools specialist; no fields | Yes - lot picker; ticket id free text | Generic run only | No ticket preview or receipt panel |
| Spot sale | Sell product chore; `sell_spot` via More tools | Partial - lot picker (evening only) | Generic run only | No destination choice |
| Standing / reputation | More tools | Partial - plain `id` text | Generic run only | No standing card |
| Missed-window penalties | No UI | No UI - Night only | Generic run only | No recovery guidance |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
- **No ranked matrix table.** `get_elevator_matrix` output lands in Inbox prose (`src/farmbench/tools/registry/logistics.ts:798`), with no side-by-side net price, basis, premium, shrink, drying, freight or queue wait, and no buyer comparison.
- **Lot targeting is fixed, ticket targeting is partial.** Inventory lots are published as `lot` records (`src/_elysia/app/src/sessions/records.ts:135-184`) and map to `lotId` options (`src/_astro/src/game/entity-options.ts:69-94`), so `haul_load`, `settle_elevator` and `sell_spot` can pick the lot. `ticketId` has no matching option family: elevator settlements surface as `settlement` records whose id is the ticket id, so the ticket must be copied from Records (`src/_astro/src/components/game/records-dialog.tsx:94-103`) and pasted.
- **No delivery calendar or capacity view.** `schedule_delivery` is a raw form; receiving capacity, booked bushels, available slots and `SLOT_FULL` alternatives are only text.
- **No lot quality table.** Holdings aggregates inventory by product and unit with a lot count (`src/_astro/src/components/play/holdings-card.tsx:125-132`), so moisture, grade and per-lot value cannot be compared before hauling.
- **Guided has no logistics flow.** Its only market chore is `sell_product` (`src/_astro/src/game/action-catalog.ts:310-316`); `sell_spot`, `schedule_delivery`, `haul_load`, `settle_elevator` and the matrix appear only through the specialist fallback (`action-catalog.ts:624-640`), and with no required argument group their dialogs render no fields (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **Missed-window penalties have no panel or recovery path.** They are applied at Night with no UI surface.
- **No ruleset or opening scenario.** New Farm accepts seed and horizon (`src/_astro/src/islands/GameScreen.tsx:542-569`), but not a scenario or ruleset (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Harvest logistics** desk: a lot table (id, crop, bu, moisture, grade, storage, est. value) and a ranked buyer matrix with net $/bu after basis, premium, shrink, drying, freight and queue, sortable and comparable side by side.
- Make the lot row the entry point: Schedule delivery, Haul, Settle and Sell spot buttons that prefill `lotId`; add a ticket picker from settlement records.
- Add a delivery calendar showing receiving capacity, booked bushels, available slots and the next open day; show queue/wait after hauling, and an elevator/destination picker instead of free text.
- Add a settlement ticket preview (gross, discounts, dockage, net, paid bushels) before posting, with a defect-reveal warning.
- Add a standing/penalty card for missed windows with the enabling action to recover.
- Render `get_elevator_matrix`, `get_storage_status` and `get_inventory` as structured panels with raw output behind a disclosure.

## Priority
P1 - ranking and booking are possible and lots are now selectable, but the matrix economics and settlement are still invisible, so the strategy is driven blind from Manual.

## Acceptance script
1. Start a Manual session; call `get_elevator_matrix` for a product or lot and confirm buyers and net prices appear in the Inbox.
2. Schedule a delivery for 500 bu tomorrow; confirm the booking and remaining capacity.
3. Haul a load using the lot picker; confirm freight posts and a queue wait is reported.
4. Settle the hauled lot with `settle_elevator` using the lot picker; confirm the ticket id also appears in Records and can be copied.
5. Compare with `sell_spot` and confirm the lot picker works but the sale cannot target an elevator or show a ticket preview.
6. Miss a delivery window, advance to Night, and confirm the penalty posts but no recovery panel exists.
7. Open More Tools and confirm the elevator actions are generic specialist entries with no fields or matrix table.

## Core dependencies (out of scope)
- Every named tool is registered (`get_elevator_matrix`, `schedule_delivery`, `haul_load`, `settle_elevator`, `sell_spot`, `get_market_standing`, `get_storage_status`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: V30-02 (Low) - no public ranking/summary tool exposes the elevator matrix.

## Post-pass update
- **What changed since the first pass:** The Records directory now publishes every id-bearing object and both Manual and Guided forms map records to entity pickers (`src/_elysia/app/src/sessions/records.ts:135-184`; `src/_astro/src/game/entity-options.ts:69-94`; `src/_astro/src/components/forms/schema-form.tsx:676-754`). Shop, Records and the More Tools index are reachable in Guided (`src/_astro/src/islands/GameScreen.tsx:606-629, 810-835`), and New Farm accepts seed/blind seed/horizon (`GameScreen.tsx:542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no ranked matrix, delivery calendar, queue/standing panel or ticket preview; destination is free text; `ticketId` has no picker; Holdings does not expose lot moisture/grade; Guided logistics dialogs are empty.
  - Core dependencies: V30-02 (no public ranking/summary tool exposes the matrix). No core tool is missing.
