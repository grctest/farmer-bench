# Weather livestock sale logistics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - livestock sales and processor pickups are real engine actions with a scheduled receivable, and the grain sale wizard shows a net-quote ticket, but there is no livestock sale wizard, no pickup schedule view and no weather-driven pickup risk anywhere in the UI.

## What the prompt asks for

- A market card with the next pickup day, that day's weather band, sale-ready animals by species and weight, and channel terms in short form.
- A seven-day pickup risk strip with a weather band and a risk word per day, each labeled as a forecast with its uncertainty.
- A sale wizard: lot selection, channel choice, net preview and confirm.
- A ticket with gross weight, price per kg or head, and each discount row with its cause ("heat shrink", "rain delay", "quality") and amount.
- Reschedule and ship-early flows with holding cost, early fee and the risk on the new date shown side by side.
- Warnings for a risky pickup day, a heavy discount, a reschedule onto a worse day, and a lot passing its weight window.
- A settled sale that mutates inventory and posts revenue, with a receipt matching the preview row for row.
- A season recap of weather-timed sales versus missed pickups.
- Hauling and loading as work orders with a crew, a vehicle and a phase.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Market card with pickup, weather, ready animals, terms | no | partial | no | `market-desk.tsx:491-494` exposes grain saleable lots and buyer terms; no livestock readiness or pickup day is shown |
| Seven-day pickup risk strip | no | no | no | No component reads weather for a pickup; `farm-summary.tsx:83-87` shows only today's high/low/rain |
| Livestock sale wizard | no | partial | no | `sell-livestock` (`action-catalog.ts:283-290`) opens a generic action dialog from the herd card (`animals-desk.tsx:976-990`); the grain wizard is crop-only (`grain-sale-wizard.tsx`) |
| Ticket with cause-labeled discounts | partial | partial | no | `sale-estimate.ts:13-43` itemises quantity, base price, grade/standing haircut, net quote and gross for grain lots; livestock sales have no ticket |
| Reschedule / ship early with costs | no | partial | no | `registry-livestock-sales.ts:552-565,1449-1468` accepts `pickupDay`, defaults to day + 14 and books a scheduled receivable; no UI previews a new date |
| Warnings: risky day, heavy discount, worse reschedule, weight window | no | no | no | No risk or weight-window alert exists for livestock lots |
| Settled sale with inventory and cash deltas | partial | partial | no | The engine removes head and books revenue (`registry-livestock-sales.ts:1470-1550`); the dashboard shows a generic turn result, not a matching receipt |
| Season recap: timed vs missed pickups | no | no | no | `season-recap.ts:295-303` has no sales section |
| Hauling and loading work orders | no | partial | no | `haul-plan.ts:8-22` maps delivery stages to actions; `worker-task-wizard.tsx` has generic chores; no livestock haul order is surfaced |

Legend: yes = the requirement is fully served today; partial = some raw capability exists but not the player-facing experience; no = nothing in the dashboard serves it.

## Gaps

- Pickup scheduling exists only as hidden form fields: `schedulePickup` and `pickupDay` (`registry-livestock-sales.ts:552-565`) are not in the action catalog, so a student cannot deliberately choose a date.
- The scheduled pickup receivable is created (`:1470-1550`) and returned in the tool result (`:1653-1660`), but nothing in `TurnContext` or `DeskViews` (`protocol.ts:931-962`) lists scheduled items; the player cannot see what is booked.
- There is no weather input to pickup outcomes anywhere in the sales engine; the prompt's risk strip would currently be pure UI projection over `context.weather.days` - honest only if labeled as such.
- The livestock sale ticket does not exist. `SaleableLotView` (`protocol.ts:647-680`) covers crop lots, and the receipt reconciliation helpers (`ticket-reconcile.ts`) are wired to grain channels.
- No weight or readiness figures are shown for a herd before selling; `herd-plan.ts:206-216` shows average weight on the herd page only.
- No discount rows with causes for livestock: weight, quality, delay and heat shrink are engine concepts with no player-facing breakdown.
- `haul-plan.ts` only handles the grain delivery stages; there is no truck, crew or loading phase row for a livestock pickup.
- No recap of timed versus missed pickups.

## Proposed UX

- **Market desk card ("Livestock pickup"):** next pickup day with a weather chip, sale-ready animals by species and weight, and channel terms in short form ("Processor: 5% standing, 14-day terms").
- **Pickup risk strip:** the next seven days as chips - Clear / At risk / Likely miss - each with a forecast icon and "forecast" label; the strip only appears when a pickup is scheduled.
- **Livestock sale wizard:** step 1 lot and head (with weight and readiness), step 2 channel (filtered to channels that accept the species), step 3 review - a ticket with gross weight, price per head, each discount row with its cause, and the net - then confirm.
- **Reschedule dialog:** old date and new date side by side with each day's risk, holding cost, expected discount change and the next slot; "Ship early" shows any early fee.
- **Receipt:** after settlement the same rows post in the journal with the inventory and cash deltas, so the receipt matches the preview row for row.
- **Missed pickup card:** "The pickup was missed: the road was impassable after 40 mm of rain. The next slot is in 3 days." Reschedule is one click with the holding cost shown.
- **Season recap addition:** sales on a clear day, sales on a risky day, missed pickups and the net difference.
- **Empty state:** "No animals are sale-ready. The pickup card appears when a lot is ready."

Primary flow: a lot becomes sale-ready -> market card -> sale wizard -> review the net and every discount -> confirm -> pickup day risk strip -> reschedule if the forecast turns -> receipt matches preview. Failure flow: missed pickup -> card explains the cause -> reschedule one click.

## Data and server needs

- Project scheduled pickups (id, herd, head, amount, pickup day, due day) into `TurnContext`, sourced from `state.scheduled` as returned by `registry-livestock-sales.ts:1653-1660`.
- Add livestock sale lots to the sales desk projection, or a parallel livestock-lot view with weight, readiness and channel, beside `SaleableLotView` (`protocol.ts:647-680`).
- Return a livestock ticket with cause-labeled discounts from the sale tool's result data; the engine already computes revenue and book value (`:1500-1550`).
- Add a weather-risk preview field per pickup day, clearly marked as a forecast, derived from `context.weather.days` until the engine owns pickup outcomes.
- Expose `pickupDay` and `schedulePickup` in the catalog action (`action-catalog.ts:283-290`) so the date is a player choice.
- Add a sales block to the season recap input (`season-recap.ts:295-303`).

## Accessibility

- Keyboard path: market card -> sale wizard -> ticket -> confirm; focus returns to the card.
- Risk and discount status carry words and icons ("at risk", "heat shrink"), not only red.
- Weight in kg, price per kg, and net in currency use tabular figures; forecasts are visibly estimates.
- Reduced motion: risk strips and counts snap to final values; dust and rain are decorative and default off.
- Plain words: "pickup", "channel", "shrink" and "delay discount" get one glossary line each.

## Player mental model and learnability

- **Prerequisites:** animals are sold by weight and quality, a truck must come, and weather can stop it.
- **Likely misconception:** that the posted price is what gets paid. Students will miss that weather, delay and quality change the net; the ticket with cause-labeled rows is the main teaching surface.
- **First success:** timing a sale before a rain day and seeing the net hold with no delay discount.
- **Teaching order:** pickup schedule -> weather risk -> net preview -> discounts -> reschedule, learned through one sale.
- **Safe practice:** practice mode; the sale is previewed with its net and can be cancelled before settling, and a reschedule is reversible until the new date.

## Usability risks

- **A sale is confirmed without the discount visible** - prevention: the net preview with every row appears before confirm; recovery: the receipt keeps the rows.
- **A reschedule lands on a worse day** - prevention: both dates' risk shown side by side; recovery: a second reschedule is one click.
- **A pickup risk is read as certainty** - prevention: the risk word carries a forecast label and a band; recovery: the seven-day strip shows alternatives.
- **The herd-status projection disagrees with the observation** - prevention: one source per number with a label; recovery: the discrepancy is explained in the detail.

## Emotional experience and pacing

- **Before:** anticipation - a lot is ready and the market is open.
- **During:** focused judgement while comparing the net, the weather and the date.
- **After:** satisfaction when the ticket matches the preview; sober acceptance when weather took a bite.
- **Peak and ending:** the peak is the first sale fully understood; the ending is the season total. Remove suspicion: no unexplained deduction on any ticket.

## Juice and feedback moments

- **Pickup risk strip updates** (level 1): the day's risk word changes with a forecast label; reduced motion: text changes in place; sound: none.
- **Ticket settles** (level 2): the net counts to its final figure and each discount row settles in order; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Truck arrives** (level 2): the pickup card flips from scheduled to in transit with the crew named; reduced motion: static badge; sound: a distant engine, opt-in.
- **Season settles** (level 3): the recap totals timed versus missed pickups, once; reduced motion: static recap; sound: a short warm chime, opt-in.

## Open questions

- Should the player see a price range for each pickup day, or only the risk words?
- How many discounts can a beginner read before the ticket becomes noise?
- Should a missed pickup be an event with a story or a pure outcome?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pickup card shows the weather risk for each pickup day as a labeled forecast.
- [ ] The sale preview shows the net and every discount with its cause before confirm.
- [ ] A missed pickup explains its cause and offers a reschedule with cost.
- [ ] The receipt matches the preview row for row.

## Core dependencies (out of scope)

- The pickup outcome rules, weather sensitivity, weight and quality discounts, and sale settlement are engine behaviour (`registry-livestock-sales.ts`); the UI displays them.
- Inventory mutation and revenue settlement are engine authority; the UI shows the result.
- Weather generation decides rain and heat; the UI attributes pickup risk to it, and may only show a forecast until the engine owns the outcome.
- Scheduled-pickup persistence is engine state; the UI needs a projection of it before it can show a calendar.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Pickup scheduling exists only as hidden form fields: `schedulePickup` and `pickupDay` (`registry-livestock-sales.ts:552-565`) are not in the action catalog, so a student cannot deliberately choose a date.
  - The scheduled pickup receivable is created (`:1470-1550`) and returned in the tool result (`:1653-1660`), but nothing in `TurnContext` or `DeskViews` (`protocol.ts:931-962`) lists scheduled items; the player cannot see what is booked.
  - There is no weather input to pickup outcomes anywhere in the sales engine; the prompt's risk strip would currently be pure UI projection over `context.weather.days` - honest only if labeled as such.
  - The livestock sale ticket does not exist. `SaleableLotView` (`protocol.ts:647-680`) covers crop lots, and the receipt reconciliation helpers (`ticket-reconcile.ts`) are wired to grain channels.
  - No weight or readiness figures are shown for a herd before selling; `herd-plan.ts:206-216` shows average weight on the herd page only.
  - No discount rows with causes for livestock: weight, quality, delay and heat shrink are engine concepts with no player-facing breakdown.
  - `haul-plan.ts` only handles the grain delivery stages; there is no truck, crew or loading phase row for a livestock pickup.
  - No recap of timed versus missed pickups.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
