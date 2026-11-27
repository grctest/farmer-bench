# Stage 2 — Deadline

Question: is the freeze threshold known early enough to act, and is it signalled?

## Design intent

`lat.md/season-workflows.md` and `lat.md/weather.md#Daily weather`: end-of-season close-out vs freezing-season timing; the prior audit found a calendar-only predicate with no observation deadline.

## What works

- `src/farmbench/engine/machinery.ts#isFreezingSeason(day, temperatureC)` (`:920-925`) uses the live temperature (<2 °C) when available, so the actual protection trigger is weather-driven.
- `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason` (`:927-931`) returns a calendar countdown; the `lay_up_machine` result publishes it as `daysUntilFreeze` (`tools/registry/machinery-logistics.ts:805`).
- `get_machinery_status` publishes `freezing` and `freezingBasis` (`temperature` vs `calendar`, `tools/registry/machinery.ts:276-278`), so the agent knows which basis is in use.

## What is broken / missing

- The countdown is the fixed `330 - day` calendar band while enforcement is temperature-based; a warm late-fall or an early cold snap makes `daysUntilFreeze` wrong.
- No `buildObservation` deadline entry names lay-up, so the compact observation gives no timed prompt to store machines (unlike winterisation, which publishes `winterisation.deadlineDay` at `observe.ts:968-976`).
- The ≥25% cold-start alert (`observe-alerts.ts:883-890`) says "keep it in the shed" but names `configure_machine`, not `lay_up_machine`.

## How to fix

- Compute `daysUntilFreezingSeason` from the seeded forecast (first day whose mean temperature < 2 °C) and publish it in `buildObservation` as a `lay_up` deadline with `enablingTool: 'lay_up_machine'`.
- Point the cold-start alert at `lay_up_machine`/`refuel`.
