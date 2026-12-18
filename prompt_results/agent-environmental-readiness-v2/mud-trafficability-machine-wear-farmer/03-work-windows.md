# Stage 3 — Work windows

Question: do fit conditions gate the available work window?

## What works

- **source-verified** `src/farmbench/engine/work-windows.ts#assessWorkWindow`
  (`work-windows.ts:189-297`) combines smoke, lightning and field trafficability into
  spray/harvest/outdoor verdicts with canonical codes `LIGHTNING_WINDOW`,
  `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK`, and an enabling tool per verdict.
  `workWindowGate` (`:304-329`) returns the code, enabling tool, cached day and restart
  delay.
- **source-verified** the smoke/lightning flags are cached for the upcoming day by the
  Night pass (`advanceWorkWindowNight`, `:148-186`), enabled by default through the
  climate system (`weather.ts:1342-1347`), and a wildfire-smoke event raises the cached
  index (`work-windows.ts:166-178`).
- **source-verified** `workWindowOperationForOrder` (`:331-338`) now maps every operation:
  `spray` → spray, `harvest` → harvest, everything else → `outdoor`. The previous audit's
  claim that only spray/harvest map is therefore stale.
- **source-verified** `createOperationWorkOrder` consults the verdict for every operation
  using *live* soil truth (`isTrafficable(field.soil) || trafficOverride`,
  `src/farmbench/tools/registry-work-orders.ts:1058-1074`), and the spray/harvest tools
  consult it at booking (`src/farmbench/tools/registry/field-work.ts:385, 683`).

## Gaps

- **source-verified** the verdict is never enforced on initial dispatch or while an order
  is active. `runScheduler` calls `workWindowGateForDispatch` only on the two resume paths
  (`src/farmbench/engine/scheduler/index.ts:1821, 1923`); the active loop (`:969-1002`) and
  the queued loop (`:1247-1253`) check only `field.trafficable`. A spray booked in the
  morning can therefore keep working through a lightning window, and a queued order can
  start in one.
- **source-verified** the `outdoor` class is trafficability-gated (`work-windows.ts:228-234,
  278-295`), and `WORK_ORDER_OPERATIONS` includes non-soil operations (`haul`,
  `transport_machine`, `construct`, `unload_grain`, `verify_field`, `milking`,
  `store_grain`, `draw_grain`; `scheduler/work-orders.ts:71-101`). On frozen ground
  `createOperationWorkOrder` therefore refuses to book them (e.g. hauling grain or building
  a structure in winter) unless the caller passes `trafficOverride`, which then prices a
  mud/frozen wear uplift on a pass that never contacts soil.
- **source-verified** the spray verdict ignores trafficability in most readouts because
  callers pass the flag positionally but not as `sprayTrafficable`, which defaults to
  `true` (`work-windows.ts:200`): `observe-views.ts:2254, 2387, 3720`,
  `observability.ts:2395, 2831`, `registry/work-windows.ts` `read`. The `spray_field`
  booking passes it correctly (`field-work.ts:196-205`), so the readout and the gate
  disagree.
- **source-verified** a `TRAFFICABILITY` verdict always names `install_tile` as the
  enabling tool (`work-windows.ts:249, 274, 292`), even when the cause is frozen ground,
  where drainage cannot help.
- **source-verified** several order creators bypass the verdict entirely: `fertilise_field`
  and `start_work_order operation=fertilize` (`registry-work-orders.ts:1358`,
  `registry/scheduler.ts:369-371`), `apply_lime`, `terminate_crop`, `irrigate_field` and
  `winterise_irrigation` never call `assessWorkWindow`/`workWindowGateForOrder`.

## Fix

- `src/farmbench/engine/scheduler/index.ts`: call `workWindowGateForDispatch` in the
  active and queued loops too (pause/hold on a closed verdict with its enabling tool).
- `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`: map operations that
  do not contact soil (`construct`, `haul`, `transport_machine`, `unload_grain`,
  `verify_field`, `milking`, `store_grain`, `draw_grain`) to a verdict class that skips the
  trafficability leg.
- Pass `{ sprayTrafficable: trafficable }` at every `assessWorkWindow` readout, and choose
  the enabling tool from `soilTrafficabilityReason` (`advance_one_day` when frozen).
