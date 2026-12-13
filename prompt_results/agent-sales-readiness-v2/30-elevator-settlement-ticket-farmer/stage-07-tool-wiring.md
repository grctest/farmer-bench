# Stage 7 - Tool wiring

**Question:** is `settle_elevator` exposed and settled through the dispatcher rather than returning a notice?

**Answer:** yes. It is a registered, phase-gated, state-mutating tool, reached through the normal dispatcher validation/invoke path.

## What works (source-verified)

- `settle_elevator` is defined in `logisticsToolEntries` (`src/farmbench/tools/registry/logistics.ts:1411-2147`), and that group is spread into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:167`). It has `phase: 'M/A/E'`, no `available` predicate and no `prerequisite` (`logistics.ts:1412-1420`), so `availableToolsForState` exposes it whenever it is the right phase (`registry.ts:954-979`).
- The dispatcher lists tools with `availableToolsForState` (`src/farmbench/runner/dispatcher.ts:525`), resolves with `findTool` (`:1070`), validates shape and schema at the boundary (`:1270-1303`), and invokes `tool.invoke(session.run.state, normalizedArgs, toolContext)` inside a try/catch that classifies handler exceptions (`:1458-1494`). There is no notice-only branch for this tool.
- The supporting chain is wired: `schedule_delivery` (`logistics.ts:1303-1410`) books receiving capacity, `haul_load` (`:952-1302`) requires a same-day booking, activates a haul work order and charges freight, haul completion moves the lot into the `elevator` receiving structure and carries provenance (`src/farmbench/engine/crop-haul.ts:471-718`), and `settle_elevator` refuses with `NOT_AT_ELEVATOR` + `enablingTool: haul_load` + `nextTool: activate_work_order` until that has happened (`logistics.ts:1504-1541`).
- The read-only companions are registered: `get_elevator_matrix` (`logistics.ts:798-946`, phase `*`), `quote_elevator_inspection` (`:2239-2307`, phase `*`) and `get_elevator_slots` (`src/farmbench/tools/registry/foundation.ts:220-229`).
- Caller price/basis/premium are ignored and echoed (`logistics.ts:1589-1592`, `:2089-2094`); only engine-derived prices enter the settlement. This matches `lat.md/tool-catalog.md` (`Markets and logistics`) and `lat.md/marketing-channels.md` (`Elevator and freight`).
- Replays are refused before the lot lookup by the state-derived receipt id (`logistics.ts:1443-1473`).

## What is broken or missing for an agent

1. **Provider schema gaps (F30-16).** The tools have no hand-written schemas; the generated fallback surface is narrowed by `readToolArgKeys`/`mutationToolArgKeys` (`registry.ts:313-368`, `:389-420`; `src/farmbench/tools/input-schema-fallbacks.ts:1411-1430`). `quote_elevator_inspection` has no per-tool entry, so `quantityBu` (read by the handler at `logistics.ts:2256-2259`) is not expressible; `get_elevator_matrix` exposes `quantityBu` but drops the handler's `bushels` spelling (`logistics.ts:822-824`). `settle_elevator` does expose `lotId`, `ticketId`, `quantityBu`, `priceCentsPerBu`, `discountCents`, `dryingCents` and `inspect`.
2. **The `inspect` argument echoes as ignored (F30-15).** `ignoredArgs` lists it (`logistics.ts:2093`) while it controls detail disclosure (`:2124-2131`).
3. **A partial haul can delete a delivery booking it did not consume (F30-17).** `haul_load` reduces the scheduled delivery by the hauled bushels (`logistics.ts:1155-1176`). At completion, `applyHaulWorkOrder` removes the first delivery row for the destination whose quantity is within `1e-6` of the hauled bushels (`crop-haul.ts:675-705`). With a 200 bu booking and a 100 bu haul, the remaining 100 bu row matches and is removed, silently cancelling the rest of the reservation (and avoiding the missed-window penalty for it). The received lot id is the haul receipt (`crop-haul.ts:84-97`), which is correct and single-shot.
4. **Delivery window vs settlement phase.** `spot_elevator` receiving slots are morning/afternoon (`src/farmbench/catalog/data/markets/markets.json`), while `settle_elevator` is allowed in the evening. That is harmless for settlement, but `haul_load` itself does not re-check the window; only the booking did.
5. **No full-season wiring regression.** No scripted year drives `schedule_delivery` -> `haul_load` -> `settle_elevator`; the scripted year sells through `sell_spot` with `scheduleHaul: true` (`src/farmbench/runner/scripted.ts:829-834`) and the settle path is only exercised by the synthetic mechanic scenario (`scripted.ts:1199-1201`). See [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md).

## How to fix

- Add hand-written input schemas (or per-tool fallback entries) for `quote_elevator_inspection` and `get_elevator_matrix` matching their handler reads.
- Drop `inspect` from `ignoredArgs` or remove the flag and always disclose the inspection row.
- At haul completion, remove the exact booking id consumed by `haul_load` (persist it on the work order effect) instead of matching by destination and quantity.
- Add a scripted end-to-end scenario (book -> haul -> settle) to the reference year or the sales mechanic set, so the wiring is regression-covered.

## Evidence

- Source symbols: `logisticsToolEntries`, `settle_elevator`, `haul_load`, `schedule_delivery`, `availableToolsForState`, `invokeToolCore`, `applyHaulWorkOrder`.
- Live-caller chain: `availableToolsForState` (`registry.ts:955`) -> dispatcher (`dispatcher.ts:525`) -> `findTool` (`:1070`) -> `validateToolArgs` (`:1284`) -> `tool.invoke` (`:1476`).
- No dispatcher probe was run; registration and reachability are read from the source chain.
