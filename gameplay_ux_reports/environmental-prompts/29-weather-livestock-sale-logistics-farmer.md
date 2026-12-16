# Weather livestock sale logistics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - livestock sales, processor pickups, weather-driven misses, discounts and a processor reputation hit are real engine behaviour, and a generic sale wizard with an itemised quote exists, but the pickup risk the engine publishes is never shown, the pickup day is a bare number, and no livestock pickup card, reschedule dialog or weather-aware ticket exists.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/29-weather-livestock-sale-logistics-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 55 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The pickup card shows the weather risk for each pickup day as a labeled forecast | UNEXPECTED FAIL | Error: the herd read publishes pickup risk and the due day · expect(received).toMatch(expected) · Expected pattern: /processorPickup\|pickup/i · Received string: "{\"turnId\":\"8ef961f5-e3bb-4ef3-a83c-5ea233dad73c\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-29-w-1fb23--day-as-a-labeled-forecast-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-29-w-1fb23--day-as-a-labeled-forecast-/error-context.md) |
| The sale preview shows the net and every discount with its cause before confirm | gap holds | gap: the sale estimate itemises grade, standing, moisture, dockage and the engine haircut, but no weather-driven discount row (heat shrink, rain delay, welfare refusal) with its cause appears (SL-01: the miss discount never posts a loss) [assertion: Error: expect(locator).toBeVisible() failed] |
| A missed pickup explains its cause and offers a reschedule with cost | gap holds | gap: the engine posts PROCESSOR_PICKUP_MISSED with reason and penalty, but no card shows it, no recovery action exists and there is no reschedule verb for the processing receivable (SL-01: the cut is never written off; SL-07: the notice names no enabling tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| The receipt matches the preview row for row | gap holds | gap: the herd sale ends in a generic action receipt, not a ticket reconciled row by row with its preview - only the grain wizard pairs a preview with SettlementTicket (SL-05: weight is silently ignored, so a preview cannot be trusted row for row) [assertion: Error: expect(locator).toBeVisible() failed] |
| Species, lot, channel, quantity and reschedule date are pickers; no lot or channel id… | gap holds | gap: the wizard picks a lot and channel but shows the raw lot id as its option label, and there is no reschedule date picker at all (SL-04: pickupDay is validated against day-of-year only) [assertion: Error: expect(locator).toBeVisible() failed] |
| Review shows net, every discount with its cause and the pickup-day weather risk before… | gap holds | gap: Review shows the estimate rows and net, but no pickup-day weather risk and no weather-driven discount with its cause; the ticket repeats no such rows (SL-03: the risk band is not the forecast the agent acts on) [assertion: Error: expect(locator).toBeVisible() failed] |
| A reschedule previews the holding cost and both dates' risk side by side | gap holds | gap: there is no reschedule dialog, so no holding cost and no side-by-side risk for the old and new pickup dates (SL-02: no pre-emptive reschedule or cancel; SL-08: a delay has no holding cost because head is removed at booking) [assertion: Error: expect(locator).toBeVisible() failed] |
| The Market desk and sale wizard at 360 px have no horizontal overflow, and confirm and… | gap holds | gap: the sale wizard has no reschedule control, so its 44 px target cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the sale wizard open | gap holds | gap: the sale wizard is an inline section with no pickup or discount ticket, so axe cannot be run against the promised surface [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The pickup card shows the weather risk for each pickup day as a labeled forecast` fails before its gap marker: Error: the herd read publishes pickup risk and the due day · expect(received).toMatch(expected) · Expected pattern: /processorPickup|pickup/i · Received string: "{\"turnId\":\"8ef961f5-e3bb-4ef3-a83c-5ea233dad73c\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".



### Notes
- `get_herd_status` returns no `details` - `/processorPickup|pickup/i` does not match results `[{"ok":true,"name":"get_herd_status"}]`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Pickup risk ahead: weather forecast, sale-ready animals, pickup schedule and channel terms on one card, with the risky day marked.
- The outcome of a pickup under rain or heat shown as at risk, delayed or missed, with the reason in plain words.
- A missed or risky pickup rescheduled with the cost and the new discount window previewed.
- Weight and quality discounts itemised with their cause on the ticket.
- The sale mutating real inventory and posting real revenue, with the receipt matching the preview.
- A season recap of what weather-timed sales earned versus what a missed pickup cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sale-ready animals and channels | partial | partial | no | `market-desk.tsx:951-963, 970-1020` guided sale over saleable lots; `animals-desk.tsx:2008-2021` herd sell tab with a cull quote; `action-catalog.ts:509-518, 1188-1207` sell, process, auction |
| Pickup schedule | partial | partial | no | `action-catalog.ts:1188-1195` send-to-processing; `action-fields.ts:874-880` exposes `pickupDay` as a 1-365 number input, not a dated slot with weather |
| Pickup weather risk | no | no | no | `foundation.ts:327-345, 671-690` computes `processorPickupRisk` and `processorPickupDue` and publishes them on the herd read (`observe.ts:1463`); no `_astro` surface reads either |
| Risk / delay / miss reason | partial | partial | no | The engine posts `PROCESSOR_PICKUP_MISSED` with reason and penalty (`livestock.ts:655-762`); `language.ts:255-260` has the plain words; no pickup card shows them |
| Reschedule with cost preview | no | no | no | No reschedule verb for the scheduled `processing` receivable; the sale books it (`livestock-processing.ts:485-525`) and the night settles it |
| Discount rows with cause | partial | partial | no | `sale-estimate.ts:35-140` itemises grade, standing, moisture, dockage and the engine haircut for any lot; no heat-shrink or delay-discount row exists because the pickup penalty is applied to the receivable |
| Receipt matches preview | partial | partial | no | `grain-sale-wizard.tsx` uses `SettlementTicket`; the herd sale is a generic action receipt (`action-dialog.tsx:883-940`) |
| Season recap of sales timing | no | no | no | `season-recap.tsx:143-158` shows money settled and estimated, not weather-timed versus missed pickups |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- `processorPickupRisk` and `processorPickupDue` are computed for the next scheduled processing item (`foundation.ts:327-345, 671-690`) but no component reads them; the only pickup surface is the raw `pickupDay` number on the processing form.
- The pickup is a scheduled receivable, not a work order (`lifecycle-verbs.ts:45-46`), yet the Market desk has no pickup row and the Contract book shows only contract receivables (`protocol.ts:1284-1291`).
- The weather strip shows a seven-day outlook (`weather-strip.tsx:143-169`) but no pickup day is marked on it, so the player cannot connect the forecast to the truck.
- A missed pickup posts a notice and a reputation hit (`livestock.ts:710-762`) with no card, no recovery action and no reschedule.
- The sale preview for livestock output is the generic estimate (`sale-estimate.ts:35-140`); heat shrink, delay discount and the welfare refusal are settled on the receivable, not previewed.
- `send_to_processing` asks for `species` and `pickupDay` as free inputs (`action-fields.ts:874-880`); species should come from the herd and the day from a calendar with risk bands.
- No season recap line for pickups kept versus missed.

## Proposed UX

- Add a **Pickup card** to the Market desk beside Saleable lots: next pickup day, weather band for that day, sale-ready head by species and weight, and channel terms in short form. Each of the next seven days is a chip with a band and one risk word - clear, at risk, likely miss - labelled as a forecast with its uncertainty.
- The risk word is the engine's `processorPickupRisk`; when it is absent, the card says "pickup risk not published" rather than guessing from the weather strip.
- **Sale wizard review** shows net, every discount row with its cause, and the pickup day's weather band in one block; the confirm button names the net it will post. Discount rows are expanded by default and the net cannot be confirmed while a row is collapsed.
- **Reschedule dialog:** old date, new date, holding cost, expected discount change, and both dates' risk side by side. The date picker marks each candidate day's band.
- **Ship early** shows the early fee before acceptance.
- After a miss, a pickup event card reads "Pickup missed: road impassable after 40 mm of rain. Next slot in 3 days." with Reschedule one click away and the holding cost shown.
- The herd sell tab keeps the cull quote but adds a pickup line when a processing sale is scheduled for that herd.
- Empty state: "No animals are sale-ready. The pickup card appears when a lot is ready."
- Season recap: Sales block with weather-timed sales, missed pickups, discounts paid and net.

## Data and server needs

- Render `processorPickupRisk` and `processorPickupDue` (id, due day, due year) from the herd read (`observe.ts:1463`; `foundation.ts:671-690`) in the pickup card and the herd sell tab.
- Publish the scheduled `processing` receivable with its amount, reduced amount, original and rescheduled day, and the miss reason, so the card can show the cost of a miss before rescheduling.
- Publish the per-day risk band for candidate pickup days (the same precip/heat severity used at `foundation.ts:334-344`) so the date picker can mark them without re-deriving weather.
- Expose a reschedule tool for a processing pickup, or extend `sell_product` with a reschedule verb; today there is none.
- Publish the discount breakdown the pickup penalty produces (weather severity, welfare refusal, capacity) on the receivable and the ticket.
- Add livestock-output lots to the sale wizard's family labels (`grain-sale-wizard.tsx:15-32` already names them "livestock"), and keep the unit shown (head, kg, L).

## Accessibility

- Keyboard path: market card → sale wizard → ticket → confirm; focus returns to the card.
- Risk and discount status carry words and icons ("at risk", "heat shrink"), not only red.
- Weight in kg, price per kg and net in currency with tabular figures; forecasts are visibly estimates.
- Reduced motion: risk strips and counts snap to final values; dust and rain are decorative and can be off.
- Plain words: "pickup", "channel", "shrink" and "delay discount" are explained once.
- At 360 px the pickup strip and ticket rows wrap or scroll vertically with no horizontal overflow; Confirm, Reschedule and Ship early are 44 px targets.
- Axe clean on the Market desk with the sale wizard open; risk words match their visible text and are not carried by colour alone.

## Player mental model and learnability

- **Prerequisites:** animals are sold by weight and quality, a truck must come, and weather can stop it.
- **Likely misconception:** that the posted price is what gets paid; students will miss that weather, delay and quality change the net. The cause-labelled ticket is the main teaching surface.
- **First success:** timing a sale before a rain day and seeing the net hold with no delay discount.
- **Teaching order:** pickup schedule → weather risk → net preview → discounts → reschedule, through one sale.
- **Safe practice:** Practice mode; the sale is previewed with its net and can be cancelled before settling, and a reschedule is reversible until the new date.

## Usability risks

- **A sale is confirmed without the discount visible** - prevention: the net preview with every row appears before confirm; recovery: the receipt keeps the rows.
- **A reschedule lands on a worse day** - prevention: both dates' risk shown side by side; recovery: a second reschedule is one click.
- **A pickup risk is read as certainty** - prevention: the risk word carries a forecast label and a band; recovery: the seven-day strip shows alternatives.
- **The herd-status projection disagrees with the observation** - prevention: one source per number with a label; recovery: the discrepancy is explained in the detail.
- **A channel is disabled with no reason** - prevention: an unavailable channel says "does not accept this species" or "no pickup this week" on the row; recovery: the list is filtered and the reason stays visible.
- **The preview net is read as the settled price** - prevention: values are labelled estimates until the ticket settles; recovery: the ticket reconciles row by row and any difference is explained.

## Emotional experience and pacing

- **Before:** anticipation - a lot is ready and the market is open.
- **During:** focused judgement while comparing the net, the weather and the date.
- **After:** satisfaction when the ticket matches the preview; sober acceptance when weather took a bite.
- **Peak and ending:** the peak is the first sale fully understood; the ending is the season total. Remove suspicion: no unexplained deduction on any ticket.

## Juice and feedback moments

- **Pickup risk strip updates** (level 1): the day's risk word changes with a forecast label; reduced motion: text changes in place; sound: none.
- **Ticket settles** (level 2): the net counts to its final figure and each discount row settles in order; reduced motion: final numbers; sound: a soft coin, opt-in.
- **Truck arrives** (level 2): the pickup card flips from scheduled to in transit with the crew named; reduced motion: static badge; sound: a distant engine, opt-in.
- **Season settles** (level 3, milestone): the recap totals timed versus missed pickups, once; reduced motion: static recap; sound: a short warm chime, opt-in.

## Open questions

- Should the player see a price range for each pickup day, or only the risk words?
- How many discounts can a beginner read before the ticket becomes noise?
- Should a missed pickup be an event with a story or a pure outcome?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pickup card shows the weather risk for each pickup day as a labelled forecast.
- [ ] The sale preview shows the net and every discount with its cause before confirm.
- [ ] A missed pickup explains its cause and offers a reschedule with cost.
- [ ] The receipt matches the preview row for row.
- [ ] Species, lot, channel, quantity and reschedule date are pickers; no lot or channel id is typed or shown as a label.
- [ ] Review shows net, every discount with its cause and the pickup-day weather risk before confirm, and the ticket repeats the rows.
- [ ] A reschedule previews the holding cost and both dates' risk side by side.
- [ ] The Market desk and sale wizard at 360 px have no horizontal overflow, and confirm and reschedule are 44 px targets.
- [ ] Axe reports no serious or critical violations with the sale wizard open.

## Core dependencies (out of scope)

- The pickup outcome rules, weather sensitivity, weight and quality discounts, and sale settlement are engine behavior; the UI displays them.
- Inventory mutation and revenue settlement are engine authority; the UI shows the result.
- Weather generation decides rain and heat; the UI attributes pickup risk to it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
