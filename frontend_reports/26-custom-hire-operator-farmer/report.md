# The custom-hire operator (selling field services)

## Verdict
**Playable with manual fallback.** Neighbour custom jobs can be quoted and accepted through the plain `id` field, and contractor capacity can be hired by field, but machinery purchase is a dead form and bookings cannot be cancelled.

## Player loop
- Read the contractor market, reputation/community standing, fleet status and profit levers.
- Buy or lease machinery, refuel, maintain and repair it, and keep the shop queue moving.
- Quote and accept neighbour custom-work offers (or post your own), hire contractor capacity, and record ancillary income within caps.
- Perform the field work on time, absorb late/failed liability, and protect standing.
- Repeat a second job cycle and reconcile machinery, fuel, labour, cancellations and revenue.

## Required actions
- Orientation: `get_contractor_market`, `get_reputation`, `get_community`, `get_machinery_status`, `get_profit_levers`.
- Capital: `buy_machine`, `lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `manage_shop`.
- Booking: `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `record_ancillary_income`, `hire_contractor`, `cancel_contractor_booking`.
- Crew: `hire_worker`, `manage_workforce`, `train_worker`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Contractor market / offers | No | Yes - read tool, output in Inbox | Generic run only | No offer board |
| Quote / accept custom job | No | Yes - plain `id` field works | Generic run only | Offer ids must be copied from Inbox |
| Post offer / record ancillary | No | Partial - raw fields | Generic run only | No compatibility or cap preview |
| Hire contractor | No | Yes - field picker plus service/operation | Generic run only | No capacity or quote comparison |
| Cancel booking | No | Blocked - `bookingId` is hidden | Generic run only | No booking list |
| Buy / lease machinery | Partial - Buy equipment button, but no equipment field | Blocked - `equipmentId` is hidden | Generic run only | Neither mode can name a machine |
| Refuel / repair / shop | No | Yes - machine picker plus action | Generic run only | Guided has no machinery upkeep |
| Hire / manage / train workers | Yes | Yes - worker picker for train/manage | Generic run only | Hire dialog may render no inputs |
| Reputation / community | No | Partial - plain `id` for reputation | Generic run only | No standing card |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
- Guided Farm has no service-business chore: `action-catalog.ts:41-337` includes only Buy equipment, Order supplies and the people actions; there is no Quote/Accept job, Hire contractor, Refuel, Repair or Shop action.
- `buy_machine` requires `equipmentId` (`src/farmbench/tools/registry/machinery.ts:826-841`). It is an entity key with no option list and no required-arg group, so Guided's dialog renders no equipment field and Manual hides it (`src/_astro/src/components/forms/schema-form.tsx:377-378`). Machinery acquisition is impossible from either screen.
- `cancel_contractor_booking` needs `bookingId` (`src/farmbench/tools/input-schema-fallbacks.json`), also hidden; there is no booking list.
- No offer board, quote comparison, job calendar, hours-conflict warning or standing panel exists; `get_contractor_market` and `get_reputation` are Inbox prose.
- Custom-job revenue is accepted through the `id` alias, but the player must find the offer id in Inbox text and retype it; no picker or copy affordance exists.
- Guided's Hire a worker dialog derives inputs only from required/allOf keys and extras; `hire_worker` declares none, so the dialog can submit an empty call.

## Recommended UX
- Add a **Custom hire** desk: neighbour offer board (client, operation, acres, rate, deadline, licence), Quote and Accept buttons, my posted offers, and a job calendar with owner-hour conflicts.
- Add a fleet panel with catalog machine picker, buy/lease price and financing preview, refuel, maintenance and a shop queue (parts, bay, job status).
- Add a booking calendar with capacity, cancellation penalty and a Cancel action that prefills `bookingId`.
- Show standing and reputation before/after each accepted, late, failed or cancelled job.
- Render contractor-market and machinery-status reads as structured tables with copyable ids.

## Priority
P1 - the revenue loop works with expert knowledge, but capital acquisition and booking management are blocked and Guided offers nothing.

## Acceptance script
1. Start a Manual session; call `get_contractor_market` and confirm offers with ids appear in the Inbox.
2. Quote and accept one offer using its id in the `id` field; confirm cash posts once and standing updates.
3. Hire a contractor for a field and confirm the booking appears in work orders.
4. Try to cancel it; confirm no booking field is rendered.
5. Try to buy a machine in Guided and in Manual; confirm neither form can select equipment.
6. Refuel and repair an existing machine from Manual; confirm cash and condition change.
7. Hire, manage and train a worker; confirm the worker picker works for train/manage.
8. Open Guided Farm and confirm no custom-hire action exists.

## Core dependencies (out of scope)
- Every named tool is registered (`get_contractor_market`, `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `record_ancillary_income`, `hire_contractor`, `cancel_contractor_booking`, `buy_machine`, `manage_shop`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: F26-02 (Low) - `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry.
