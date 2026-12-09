# Custom planting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-08-custom-planting.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The engine already rejects an immediate planting hire and points to `plant_field`, and `Plant a crop` is a first-class Guided chore, but nothing in the UI carries the booking into the planting step, so the two-step nature of the job is invisible.

## What the prompt asks for

- Book planting capacity early, then complete the actual planting as a separate step.
- Make the enabling path obvious: a booking never creates a stand; `plant_field` does.
- Teach the real gates: seed on hand, soil temperature, frost and moisture.
- Keep the economics honest: the hire and the seed are separate costs, and the stand outcome is visible.
- Keep standing as crew access, not price.
- Provide a hand-off card, a seed picker, a soil-temperature panel, a stand report and a plan-queue card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the planting window and soil temperature | no | no | no | Field views (`farm-board.tsx`, `selected-entity.tsx`) show crop/stage/acres only; `WeatherCard` is generic |
| Book a planting crew | partial | partial | partial | Specialist `hire_contractor` action via "More tools" -> `ActionDialog`; Manual via `schema-form.tsx` |
| Reject immediate use and redirect | no | no | no | The engine returns `ENABLING_TOOL_REQUIRED` with `enablingTool: plant_field`; the UI shows a code only |
| Carry the booking into planting | no | no | no | `plant_field` form does not show the booking id or a hand-off card |
| Plant the field | yes | yes | partial | "Plant a crop" is in `action-catalog.ts`; `plant_field` in `PlayScreen.tsx` |
| Buy seed | partial | yes | partial | "Order supplies" chore and `ShopDialog` in Guided; `order_input` form in Manual |
| Preview stand and costs | no | no | no | No stand preview; preview shows changed sections only |
| Stand report and two cost lines | no | no | no | No stand report; journal has code-level lines |

## Gaps

- `Guided Farm`: no "Planting window open" field card, no planting board entry, no hand-off card and no stand report. Contract and planting actions live in different menus with no link.
- `ActionDialog`: no "What happens next" checklist (seed on hand, soil temperature, plant field) and no redirect when the engine rejects immediate use.
- `Plant a crop` form: no seed picker tied to inventory, no "not enough seed" state, no soil-temperature readout and no stand preview.
- `PlayScreen.tsx`: `hire_contractor` and `plant_field` are unrelated forms; there is no plan-queue or booking view.
- `JournalPanel`: crew expense and seed cost are not shown as separate reconciled lines.
- `RecordsDialog`: contractor bookings are skipped by `records.ts`, so a booking cannot be inspected after the form closes.
- `AIScreen`: no decision line recording the rejection and redirect; the transcript lists tool names.

## Proposed UX

Add a **Planting hand-off** card that persists until the field is planted.

- **Field card:** "Planting window open - soil 12 C" with `Book crew` and `Plant field` verbs.
- **Planting board card:** "Custom planting - reserves a planting crew, you still plant the field", "$32-$80/acre by demand", next week and capacity pill.
- **Booking wizard:** Field -> Week -> Review. Review carries a "What happens next" checklist: seed on hand, soil temperature, plant field.
- **Hand-off card:** a persistent card with a large `Plant field` button, seed picker, soil thermometer and frost risk. It appears in the plan tray and on the field card after booking, and receives focus.
- **Seed picker:** crop, variety, bags, cost, and a "not enough seed" inline state with a Shop link.
- **Stand report:** population versus target, emergence forecast, seed used and a link to scouting.
- **Contract card:** "Crew booked Week 6 - 3 crew-days - $X. Planting: not done."

Primary flow: notice -> book crew -> hand-off card -> buy/select seed -> plant -> stand report -> reconcile crew + seed costs.

## Data and server needs

- Add a `planting` projection to `TurnContext`: soil temperature and band per field, moisture, frost outlook, seeding window, seed inventory by crop, and expected stand at a given population.
- Add `contractors` quotes/capacity for `plant` and `contractorBookings` from `state.scheduled`, with a `bookingId` that `plant_field` can accept.
- Surface `ENABLING_TOOL_REQUIRED` and its `enablingTool` as a typed result so the dialog can render a redirect button instead of a code.
- Add a `StandReportView` and separate crew/seed ledger lines to the protocol; persist the report server-side.
- Reuse `crops[].seedRateQuantity` (already in `TurnContext`) for the seed-unit suggestion shown in `action-catalog.ts`.

## Accessibility

- Soil temperature has a numeric value, a unit and a labelled band, never colour alone.
- The hand-off card is reachable from the plan tray and the field card; focus moves to `Plant field` after booking.
- Confirmation announces crew cost and seed cost separately.
- Money is dollars; seed is bags; population is plants/acre with units.
- Reduced motion removes sprout animations; the stand numbers carry the result.
- Forms keep required fields first and collapse advanced depth/population controls.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can book a planting crew and then plant the field without guessing that these are two steps.
- [ ] The UI rejects immediate use and names the planting action.
- [ ] Seed and soil temperature are visible before planting.
- [ ] The stand report and two cost lines appear in the journal after planting.
- [ ] A booking with no seed or cold soil remains recoverable, not wasted.
- [ ] Cancelling previews penalty and standing and leaves seed untouched.

## Core dependencies (out of scope)

- Stand establishment, emergence, population and depth quality are engine-owned; the UX shows their outcome and does not redesign them.
- Whether a cold-soil planting is allowed with a yield penalty or fully blocked is a core rule; the UI adapts to either.
- Seed genetics and variety catalogs are separate content systems; the picker reads what exists.
