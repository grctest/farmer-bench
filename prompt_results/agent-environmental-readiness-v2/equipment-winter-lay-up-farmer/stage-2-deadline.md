# Stage 2 — Deadline

Question: is the freeze threshold known early enough to act, and signalled?

## Design intent

`lat.md/season-workflows.md` fixes a 365-day horizon; `lat.md/machinery-labor.md#Acquisition and auctions` ties lay-up to a seasonal notice.

## What works (source-verified)

- `src/farmbench/engine/machinery.ts#daysUntilFreezingSeason(day)` (`:1256-1259`) returns `330 - day` inside the season and 0 once `day <= 45 || day >= 330`; `isFreezingSeason(day, temperatureC)` (`:1248-1253`) overrides the calendar with a real temperature below 2 °C.
- `lay_up_machine`'s dry-run preview publishes `daysUntilFreeze: daysUntilFreezingSeason(state.clock.day)` (`tools/registry/machinery-logistics.ts:1219-1225`), so an agent can stage the decision before the freeze.
- The Night pass in `realism_v1` stores on the first freezing night (`machinery-system.ts:1542-1544`); in `standard` the tool may be called any M/A/E day (`machinery-logistics.ts:1119-1120`).
- Notice `MACHINE_LAID_UP` is emitted both by the tool (`:1285-1287`) and by the Night helper (`machinery-system.ts:1621-1624`).

## What is broken / missing for an AI agent

- `daysUntilFreeze` is only returned for `dry_run: true`; the committed action result omits it, so an agent that lays up immediately cannot record how early it acted.
- The published `daysUntilFreezingSeason` is a calendar prior; a warm autumn can delay the real freeze while the agent is told 0 days remain, and `observe.ts` does not publish `daysUntilFreezingSeason` as a standing field.

## How to fix

- Return `daysUntilFreeze` and `isFreezingSeason` in the committed tool result, and publish both in `get_machinery_status`.
