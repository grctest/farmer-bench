# Machine operator specialty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-10-machine-operator-specialty.md` against the current FarmBench dashboard.

## Verdict

Partially supported - field operations (till, plant, spray, harvest) run with machine/operator inputs and machines appear in Holdings, but there is no machine card, work-order builder, header picker, combine settings, loss estimate or contractor fallback.

## What the prompt asks for

- Make field and harvest work a staged, checkable plan: operator, machine, implement, field, settings.
- Teach care: engine hours, service intervals, condition bands, grounding and lay-up.
- Make setup matter: header fit for the crop and combine settings inside the window, with harvest loss shown.
- Make limits honest: fuel reserve, cold starts, mud, one operator on one machine.
- Offer a clear contractor fallback when your own capacity is short.
- Provide a machine card (condition ring with band, engine hours, hours to service, fuel gauge with reserve line, badges for cold start, laid up, leased, out of service).
- Provide an operator card (specialty, skill, fatigue, today's assignment, reliability).
- Provide a work-order builder (operation, field, machine/implement/operator trio with compatibility ticks, harvest settings, right-hand summary).
- Provide a combine setup panel (three sliders with green windows, a "why" line each, live loss estimate) and a header picker that disables incompatible headers with a reason.
- Provide a contractor fallback card with quote, availability and crew days left.
- Preview hours, fuel burn versus reserve, wear added, expected loss, wage and contractor cost, and the completion window.
- Warn about grounded machines, fuel below reserve, mismatched headers, out-of-window settings and busy operators.
- After commitment: journal line, updated hours and condition, field progress, and loss or delay lines.
- Recovery for no qualified operator, grounded machine, out of fuel, overdue service, mismatched header and capacity shortfall.
- In AI mode, show the bind decision, settings, gate results and financial outcome per machine-day.
- Keyboard builder, typed slider values, meters with numbers and words, loss as percent plus bushels/dollars, switchable units, reduced motion and table alternatives.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign machine-operator specialty | no | partial | no | `manage_workforce` shortcut; `workforce-panel.tsx` has no specialty chip |
| Create a work order with machine, implement, operator | partial | partial | no | `action-catalog.ts` `till`, `plant`, `spray`, `harvest` accept machine/operator text; `start_work_order` is specialist-only |
| Header picker and combine settings | no | no | no | No header or settings data is projected or rendered |
| Machine card with hours, service, fuel, badges | partial | partial | no | `holdings-card.tsx` machine rows show condition and "down"; `observation.ts` machines have no hours or fuel |
| Operator card | no | partial | no | `holdings-card.tsx` worker rows show skill, injured/ill; `workforce-panel.tsx` adds wage/fatigue |
| Service, refuel, lay-up | no | partial | no | Registry tools exist and appear in `PlayScreen`'s tool browser; no machine-scoped surface |
| Harvest loss estimate | no | no | no | No loss data or component |
| Contractor fallback with quote | no | partial | no | Contractor tools exist in the registry; no planner or quote card |
| Preview hours, fuel, wear, loss, cost | partial | partial | no | `action-dialog.tsx` / `PreviewResults` show code, sections, primitive details |
| Blocked bind with exact gate and fix | partial | partial | no | Tool `prerequisite` is shown as a title/tooltip; no structured gate list |
| AI bind-decision view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` machine fields are free-text (`machine_id`, `operator`) with an "auto-bind" hint; there is no compatibility check, header or settings.
- `src/_astro/src/components/game/selected-entity.tsx` supports field, herd and building only; machines have no detail surface.
- `src/_astro/src/components/play/holdings-card.tsx` shows `cond 82%` and `down`; no hours, service due, fuel or lay-up badges.
- `src/_astro/src/game/view-model.ts` has no machine view; `observation.ts` projects only five machine fields.
- `src/_astro/src/islands/PlayScreen.tsx` `EntityList` renders work orders as a truncated string per row with no bind status or actions.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show hours, fuel, wear or loss; it forwards primitive details only.

## Proposed UX

- **Machine card (Guided, selected machine or Holdings drawer in Manual):** a condition ring with band label (Good / Worn / Poor / Grounded), engine hours "1,240 h", "Service due in 6 h", fuel gauge with a reserve line, and badges Cold start, Laid up, Leased, Out of service. Buttons Service, Refuel, Lay up / Warm up.
- **Operator card:** specialty chip, skill, fatigue, today's assignment and reliability ("18 jobs, 1 late").
- **Work-order builder:** stepper Operation -> Field -> Machine/implement/operator -> Settings -> Review. The machine/implement/operator trio shows compatibility ticks; incompatible entries say why ("Header doesn't fit corn").
- **Combine setup panel:** three sliders (concave, fan, ground speed) with green target windows, a "why" line each, and a live loss estimate both as percent and estimated bushels/dollars.
- **Header picker:** enabled headers cover the standing crop; others are disabled with "Doesn't fit this crop".
- **Right-hand summary:** hours, fuel burn versus reserve, wear added, expected loss, wage, contractor cost if chosen, completion window.
- **Contractor fallback card:** appears when capacity is short - "No operator free. Custom combine: $X, available in 3 days, 2 crew days left" with Book contractor.
- **Blocked bind:** rows for operator availability, machine condition, fuel, header fit, settings window, with a Fix link each.
- **After commitment:** field progress bar, machine hours/condition update and a journal line; if settings or weather hurt the result, a loss line explains why.
- **Primary flow:** board says "Ready to harvest" -> open builder -> pick field and operation -> pick machine/header/operator -> tune settings -> read the loss estimate -> preview -> run -> see hours, condition and field progress update.

## Data and server needs

- Extend the `machines` projection in `observation.ts`/`protocol.ts` with engine hours, hours to service, fuel, capacity, header scope, lay-up state and condition band.
- Add `machineryDetail` (service history, attached implement, compatibility list) and an `operators` view derived from workers with specialty and assignment.
- Add a `workOrders` typed projection (field, operation, machine, operator, status, hours, cost) instead of raw records.
- Extend `PreviewResult` with hours, fuel, wear, loss, wage and completion window for work-order tools.
- Surface blocked binds as structured rows with code, reason and enabling tool; tool `prerequisite` is currently a single string.
- Add `GET /api/sessions/:sessionId/machines/:machineId` and `GET /api/sessions/:sessionId/work-orders`; reuse `/preview`.

## Accessibility

- Builder is keyboard-navigable; sliders also accept typed values.
- Condition, fuel and loss meters carry numbers and words.
- Harvest loss shows percent plus estimated bushels or dollars.
- Units follow Settings (acres/hectares, litres/gallons, mph/km/h) with exact internal values.
- Reduced motion stops field progress animation; the text remains.
- Compatibility lists can be read as a table, not only chips.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can create, preview and run a harvest order without reading JSON.
- [ ] A machine that is grounded, laid up, cold, or out of fuel is blocked with a specific reason and a fix.
- [ ] Header fit is enforced and explained before the order can start.
- [ ] Combine settings show their effect on loss inside the setup panel.
- [ ] Capacity shortfall offers a priced contractor fallback instead of silently dropping work.
- [ ] Engine hours, condition and service due dates are visible on the machine card at all times.
- [ ] Rejected orders consume no fuel or engine hours and mint no crop work.

## Core dependencies (out of scope)

- Wear curves, breakdown rolls, service intervals, loss math, cold-start penalties, trafficability and contractor pool sizing are engine rules. The UX surfaces them.
- Machine power, capacity and header scope are catalog data. The UX reads them.
- Off-duty life is not simulated; no housing or family screens for operators.
