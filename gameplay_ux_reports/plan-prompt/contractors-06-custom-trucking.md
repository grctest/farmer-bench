# Custom trucking - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-06-custom-trucking.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The engine separates the hire (`hire_contractor` with `service: trucking`, recorded-only) from the real haul (`schedule_delivery`, `haul_load`), but the dashboard shows neither the split nor the freight reconciliation, so a student can easily believe the booking moved grain.

## What the prompt asks for

- Hire trucking capacity without ever implying that paying a crew moved grain.
- Make "book a crew" versus "make a delivery" obvious at every step.
- Teach freight planning: post-harvest peaks, quotes that move with booked share, and a buyer plus receiving window.
- Keep driver rules honest: CDL or farm exemption, axle limits and load weight belong to the delivery.
- Reconcile the crew expense against real freight and receivables.
- Provide a delivery planner ("Who moves it?"), a contract card with "Next: schedule delivery", a driver-rules explainer and a freight panel.
- Never let a booked crew create inventory movement or a receivable on its own.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See bins near capacity | no | no | no | `HoldingsCard` lists inventory in Manual; Guided has no bin card and no capacity warning |
| Book a trucking crew | partial | partial | partial | Specialist action in `GameScreen.tsx` -> "More tools" -> `ActionDialog`; `hire_contractor` via `schema-form.tsx` |
| Distinguish hire from delivery | no | partial | no | The engine returns `recordedOnly`/`nextEnablingTool`; the UI shows it only as raw preview/inbox details |
| Quote per week and capacity | no | no | no | `get_contractor_market` output is raw text in `inbox-card.tsx` |
| Delivery planner with buyer, bin, tonnes, date | no | partial | no | `schedule_delivery` is a generic form in `PlayScreen.tsx`; no planner or split view |
| Driver-rule and axle badges | no | no | no | No projection of CDL/exemption or axle limits in `TurnContext` |
| Freight/receivable reconciliation | no | no | no | `JournalPanel` shows code-level lines; the ledger is not projected into the UI |
| Cancel crew with penalty preview | partial | partial | no | `cancel_contractor_booking` is a tool; no contract card |

## Gaps

- `Guided Farm`: no grain-bin card, no "Move grain" verb, no plan-queue card with a "Next: schedule delivery" step, and no freight panel. The trucking hire is buried behind "More tools" with a free-text service.
- `ActionDialog`: no banner stating "This books crew and cost. It does not move grain, waive driver rules or raise axle limits."
- After booking, nothing deep-links to the delivery path; `hire_contractor` trucking returns `nextEnablingTool: haul_load` but the UI discards it into a details list.
- `PlayScreen.tsx`: `schedule_delivery` and `haul_load` are separate generic forms with no shared context, no driver-rule badge and no receiving-window display.
- `JournalPanel`: no link between the crew cost and the later freight line, so the double spend is hard to understand.
- `RecordsDialog`: bookings in `state.scheduled` are skipped by `records.ts`; no contract card exists.
- `AIScreen`: no decision line comparing "booked crew (cost only)" with "scheduled elevator delivery"; the transcript lists tool names only.

## Proposed UX

Add a **Grain logistics** card to the Guided Farm and a two-step trucking flow.

- **Bin card:** stock, moisture, storage left, and a "Move grain" verb when a bin is tight.
- **Trucking board card:** "Custom trucking - books a hauling crew; the delivery is separate", "$9-$22.50/acre by demand", next week and capacity pill.
- **Booking wizard:** Field -> Week -> Review, where Review repeats the split and shows total and penalty.
- **Contract card:** "Crew booked for Week 31 - 4 crew-days - $X. Grain not moved yet. Next: schedule delivery" with a deep link.
- **Delivery planner:** buyer, bin, tonnes, distance, a "Who moves it?" segment (Hired crew / Owned truck / Elevator), a driver-rule badge (CDL / farm exemption), an axle-limit warning, expected freight and the receiving window.
- **Driver-rules explainer:** a small card on CDL versus exemption and axle limits, in plain student language, with the current load's status.
- **Freight reconciliation:** a season table of crew hire cost, actual freight, elevator fees, receivables and a net line.
- **Failure states:** blocked delivery names the rule and the fix (split the load, use the elevator, hire a qualified driver) while the crew booking stays visible.

Primary flow: bin filling -> choose path -> book crew -> contract card -> delivery planner -> deliver -> bin drops and freight/receivable post -> reconcile.

## Data and server needs

- Add a `logistics` projection to `TurnContext`: bin stock and capacity, open deliveries, driver-rule status for a candidate load, distance basis, freight estimate and receiving windows.
- Add `contractors` quotes/capacity for `trucking` and `contractorBookings` from `state.scheduled`.
- Add a `freight` ledger projection (contractor expense, freight, elevator fees, receivables) because `records.ts` skips `ledger`.
- Carry the `nextEnablingTool` and `recordedOnly` fields from the tool result into the contract card instead of dropping them.
- Protocol views (`ContractView`, `FreightReconciliationView`) in `protocol.ts`, plus a detail route or session-detail extension.

## Accessibility

- The hired/owned/elevator split uses text labels plus icons, not colour alone.
- Axle and driver-rule warnings are inline with a summary announced at the top of the form.
- The freight table has a caption, keyboard sorting and a text summary.
- Money is dollars with cents; tonnes and bushels carry units.
- Reduced motion stops the truck animation; the delivery log carries the same information.
- The "next step" chip is keyboard reachable and focus returns after dialogs close.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can book a trucking crew and then complete a delivery without confusing the two.
- [ ] The UI states before booking that the crew does not move grain or waive driver rules.
- [ ] A delivery changes bin stock and posts freight/receivable exactly once.
- [ ] A blocked delivery explains the driver/axle rule and offers a valid next action.
- [ ] The journal links the crew cost to the later freight.
- [ ] Cancelling shows penalty and standing, then leaves no phantom delivery.

## Core dependencies (out of scope)

- Full truck routing, distance-based freight, axle-weight physics and CDL/exemption enforcement are engine-owned; the prompt requires their outcomes to be surfaced, not reimplemented.
- Whether a trucking crew should ever unlock owned-truck dispatch is a core design choice; here the crew is only capacity and cost.
- The catalog has no named trucking company identity; a named provider with a portrait would be content/catalog work.
