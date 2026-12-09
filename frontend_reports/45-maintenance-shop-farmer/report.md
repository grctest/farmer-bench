# The maintenance-shop farmer

## Verdict
**Playable with manual fallback.** Machines and open shop jobs now appear in the Records directory and become pickers, so service, repair and job completion can be addressed from Manual. Ordering the first parts still needs a free-text part id, and Guided has no shop, parts or machinery-status chore. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read machinery condition, engine hours, service countdown, parts on hand/ETA, bay hours and open jobs.
- Order parts ahead of need and watch lead times.
- Schedule maintenance before the due date; open, work and complete repair jobs within bay and cash limits.
- Avoid breakdowns during work windows, recover grounded machines, and keep resale value honest.
- Reconcile parts, service, repair, fuel, downtime, avoided loss and NAV across preventive and reactive strategies.

## Required actions
- Read: `get_machinery_status`, `manage_shop action=due|status`, `get_observation`.
- Parts: `manage_shop action=order partId=... quantity=...`.
- Service: `schedule_maintenance` (evening).
- Repair: `manage_shop action=open|complete`, `repair_machine vendor=dealer|yard`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Machinery status and due list | No shop display; More tools read | Yes - read tools, Inbox; Holdings shows condition | Generic run only | No shop dashboard |
| Order parts | More tools specialist; no fields | Partial - `partId` free text, quantity | Generic run only | No parts catalog or stock view |
| Schedule maintenance | More tools specialist; no fields | Yes - machine picker, evening phase | Generic run only | No due/service preview |
| Open a shop job | More tools specialist; no fields | Yes - machine picker; part id text | Generic run only | Job cannot be described without a part id |
| Complete a shop job | More tools specialist; no fields | Yes - job picker once a job exists | Generic run only | No open-job list in Guided |
| Dealer or yard repair | More tools specialist | Yes - machine picker, vendor and condition defaults | Generic run only | No Guided repair chore |
| Breakdown avoidance | No | Partial - via alerts and Holdings | Generic run only | No grounded/out-of-service badge in Guided |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- **No shop chore in Guided.** Guided's only machinery actions are Buy equipment and Order supplies (`src/_astro/src/game/action-catalog.ts:276-288`); `manage_shop`, `schedule_maintenance`, `repair_machine` and `get_machinery_status` appear only through the specialist fallback (`action-catalog.ts:624-640`), and their dialogs render no fields because the schemas declare no required argument group (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **Parts are only half-addressable.** `machineId` is a picker from machine records, and `jobId` becomes a picker once a repair job exists (shop jobs are walked into Records as `job` records; `src/_elysia/app/src/sessions/records.ts:135-184`; `src/_astro/src/game/entity-options.ts:69-94`). But `partId` has no record until a part is already on hand, and the `SHOP_PARTS` catalog is not published anywhere in the UI - `manage_shop action=status` returns only on-hand lines and the machinery reads carry no parts list - so the first order is a blind free-text id (`src/_astro/src/components/forms/schema-form.tsx:732-754`).
- **No shop board.** Due services, parts on hand/ETA, bay hours, open jobs and cash gates are discoverable only through Inbox text; there is no dedicated panel.
- **Machinery is invisible in Guided.** The farm board shows fields, herds and buildings only (`src/_astro/src/components/game/farm-board.tsx:45-53`), so condition, grounded state and repair ETA appear only in Manual's Holdings card.
- **Shop has no parts tab.** The Shop is now reachable (`src/_astro/src/islands/GameScreen.tsx:607-613`) but only routes to machinery purchase, livestock, inputs and people (`src/_astro/src/components/game/shop-dialog.tsx:114-148`).
- **No ruleset or opening scenario.** New Farm accepts seed, blind seed and horizon (`GameScreen.tsx:542-569`) but no ruleset/scenario (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Shop** card: machines sorted by condition/due, parts stock and ETA, open jobs, bay hours and cash, with Order part / Schedule service / Open job / Complete job / Repair buttons.
- Add a parts catalog picker (part id, name, lead days, cost) backed by `manage_shop action=status`.
- Add Guided chores **Service a machine** and **Repair equipment** using the existing machine picker.
- Show grounded/out-of-service/repair-ETA badges on the farm board and in the HUD.
- Render `get_machinery_status` and `manage_shop action=due` as a structured due list with the next action per machine.

## Priority
P1 - the shop is the persona, and it currently runs only from Manual with a blind part id on the first order.

## Acceptance script
1. Start a Manual session; call `get_machinery_status` and `manage_shop action=due`; confirm condition, due dates, parts and jobs in the Inbox.
2. Run `manage_shop action=order`: confirm `partId` is a free-text field (no catalog picker) and order a known part.
3. In the evening, `schedule_maintenance` on a machine with the machine picker; advance and confirm condition improves and the cost posts once.
4. `repair_machine vendor=dealer` on a worn machine; confirm the quote, downtime and condition gain.
5. Open a shop repair job (machine picker plus part id), then complete it with the job picker; confirm the job id is selectable only after it exists.
6. Open More Tools and confirm the shop actions are generic specialist entries with no Guided chore or shop board.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`manage_shop`, `schedule_maintenance`, `repair_machine`, `get_machinery_status`); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: MSH-12 (Medium) - event damage sets `condition: 0` without recomputing resale, so damaged machines keep pre-damage NAV.

## Post-pass update
- **What changed since the first pass:** Entity-key fields now render (picker when records match, hinted text otherwise) instead of being hidden (`src/_astro/src/components/forms/schema-form.tsx:676-754`), backed by the Records directory (`src/_elysia/app/src/sessions/records.ts:135-184`). Shop, Records and More Tools are reachable in Guided (`src/_astro/src/islands/GameScreen.tsx:606-629, 810-835`), a crew panel exists (`workforce-panel.tsx`), and New Farm accepts seed/horizon (`GameScreen.tsx:542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no shop board or parts catalog picker; Guided shop dialogs collect no arguments; no machinery status in Guided; Shop has no parts tab; no grounded badges.
  - Core dependencies: MSH-12 (damaged machines keep pre-damage resale/NAV). No core tool is missing.
