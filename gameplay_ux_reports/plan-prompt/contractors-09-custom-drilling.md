# Custom drilling - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-09-custom-drilling.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `hire_contractor` (`service: drill`) and `plant_field` exist, but the dashboard gives no drill-versus-planter comparison, no visible pool size and no hand-off, so the one thing the prompt wants taught - a cheaper, tighter service - cannot be learned from the UI.

## What the prompt asks for

- Hire a drilling crew for small-grain or cover-crop seeding and complete the drilling as a separate step.
- Make the distinction from row-crop planting legible: crop fit, price, tighter capacity, same plant action.
- Show the enabling path: booking is capacity; drilling needs seed and a soil-temperature gate.
- Keep the tight spring pool honest: booked share visible, no way to buy extra crew-days.
- Provide a service comparison drawer, a hand-off card, a stand report and separate costs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Identify a small-grain/cover field and drill window | no | no | no | `farm-board.tsx` shows crop/stage/acres; no window or cover-crop context |
| Hire a drilling crew | partial | partial | partial | Specialist `hire_contractor` action via "More tools" -> `ActionDialog`; Manual via `schema-form.tsx` |
| Compare drilling vs planting | no | no | no | No service comparison; both are the same generic tool with a free-text service |
| See the smaller pool | no | no | no | `get_contractor_market` output only as raw inbox text |
| Hand off to the drill action | no | no | no | No booking card; `plant_field` form is separate |
| Buy cover seed | partial | yes | partial | "Order supplies" chore/Shop in Guided; `order_input` in Manual |
| Seed and soil-temperature gates | no | no | no | No projection; engine errors only |
| Stand report and two cost lines | no | no | no | No stand report; journal is code-level |

## Gaps

- `Guided Farm`: no drill-specific field card, no board entry and no hand-off. "Hire contractor" does not say which service fits which crop.
- `ActionDialog`: the `service` field is free text; a student must know the word `drill`. There is no note that the crew does not supply seed.
- No comparison surface between drilling and planting, even though both are the same underlying hire and plant path.
- `PlayScreen.tsx`: no full 9-week scan when the tighter pool pushes the next available week far out.
- `JournalPanel` / `RecordsDialog`: no stand report, no booking inspection (bookings in `state.scheduled` are skipped), no separate crew/seed lines.
- `AIScreen`: no decision line comparing the two services; transcript lists tool names.

## Proposed UX

Add a **Seeding** board that treats planting and drilling as siblings.

- **Field card:** "Drill window - small grain / cover crop" with soil temperature and residue.
- **Drilling board card:** "Custom drilling - small-grain and cover-crop seeding crew", "$28-$70/acre by demand", next week, and a capacity pill with a "small pool" note.
- **Service comparison drawer:** a two-column table (drilling vs planting) with row headers: best crops, base price, typical pool size, what each is for.
- **Booking wizard:** Field -> Week -> Review, with a seed and soil-temperature checklist. The 9-week scan is shown in full, even when the next slot is far.
- **Drill hand-off card:** seed picker, soil thermometer, `Drill field` button and "the crew does not supply seed".
- **Stand report:** drilled population, emergence outlook, residue note and seed used.

Primary flow: choose crop -> compare services -> book the drill pool -> hand-off -> buy/select seed -> drill -> stand report.

## Data and server needs

- Add a `seeding` projection to `TurnContext`: per-field soil temperature, residue cover, seed inventory, expected stand, plus a service-comparison record for `drill` vs `plant` (price, pool, crop fit).
- Add `contractors` quotes/capacity for `drill` and `contractorBookings` from `state.scheduled` with a `bookingId` accepted by `plant_field`.
- Surface the `ENABLING_TOOL_REQUIRED` redirect and the `nextAvailableWeek` scan as typed fields, not just tool text.
- Add a `StandReportView` to `protocol.ts` and persist it; keep crew and seed ledger lines distinct.

## Accessibility

- The drilling-versus-planting comparison is a proper two-column table with row headers, not a colour-coded diagram.
- Soil temperature and seed quantities have units and text bands.
- The hand-off card receives focus after booking; confirmations announce both costs.
- Money is dollars; rates per acre; seed in bags and plants/acre.
- Reduced motion removes seed-row animation; the stand report carries the result.
- Long quote strips scroll with the keyboard and have a text summary.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell drilling from planting and justify the cheaper service.
- [ ] Booking then drilling is two clear steps, with the hand-off never lost.
- [ ] The smaller crew pool is visible as remaining crew-days before booking.
- [ ] Seed and soil temperature gate the drilling action with plain-language messages.
- [ ] The stand report and both cost lines are inspectable in the journal.
- [ ] A full week offers the next available week across the full scan.

## Core dependencies (out of scope)

- Drilling-versus-planting agronomy, emergence and residue handling are engine-owned; the UI translates their outcomes.
- Cover-crop benefits (erosion, nutrients, grazing) are separate core systems; the prompt only shows what exists.
- Whether drilling and planting share one crew pool or two is a simulation design question; the UX reflects the configured pool.
