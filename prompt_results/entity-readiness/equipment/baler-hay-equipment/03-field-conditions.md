# Stage 3 — Best and worst field conditions (trafficability, mud, frost, forced work)

**Stage verdict: Fully functional**

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `manage_work_windows` (`read`/`enable`), `activate_work_order` with `trafficOverride`, `createOperationWorkOrder` with `trafficOverride`; `get_field_status` / `get_observation` publish work-window and field trafficability. | source-verified |
| Registration / availability | Work-window tool phase `*` (`registry/work-windows.ts`), read-only; `trafficOverride` is a bounded work-order argument echoed in planning, not a caller-created capacity. | source-verified |
| Handler | `engine/work-windows.ts#assessWorkWindow`, `#workWindowGate`; `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `registry-work-order-activation.ts#activateOperationWorkOrder`. | source-verified |
| Engine mutation | `machinery.ts#weatherWearMultiplier` (mud 2.5, frozen 1.6, forced ×1.5), `#terrainFuelUplift` (mud +0.15, frozen +0.05, forced +0.10); `machinery-system.ts#createMachinerySystem` pauses a frozen-field order unless override. | source-verified |
| Scheduler / Night caller | `machinery-system.ts#createMachinerySystem` frozenPauses set (lines ~275–304) and wear pass (lines ~360–409); scheduler applies `forcedWorkWeatherContext` for override orders. | source-verified |
| Persisted state / invariants | `order.trafficOverride`, `machine.mudWorkHours`, `machine.weatherWearDeltaPct`; invariants bound weather/condition fields. | source-verified |
| Observation / alert | `projectForageWindrows` publishes windrow moisture, safe band, `daysToBaleWindow` from a seeded forecast; `workWindowAlerts` publishes `TRAFFICABILITY` with enabling tool `install_tile`/`manage_work_windows`. | source-verified |
| Ledger / NAV | Forced work's extra wear/fuel priced into `postWorkOrderCosts` (`weatherWearMultiplier` in the wear value, `terrainFuelUplift` in burn) — mud/frost cost real cash. | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — windrow moisture and forecast are disclosed by `buildObservation` before bale commitment; `manage_work_windows` read supplies the verdict; no hidden field truth needed.
- **Executed** ✅ — a wet/frozen-field order is refused by the default gate (`WORK_WINDOW_CLOSED` / `TRAFFICABILITY`) and paused mid-run by `machinery-system.ts` when the field freezes; `trafficOverride` is the explicit priced alternative.
- **Effective** ✅ — mud ×2.5, frozen ×1.6, forced ×1.5 wear; forced/frozen/mud fuel uplift; a 1.5 m pass is a real window decision because drying/curing and trafficability both gate it.
- **Observable / recoverable** ✅ — alerts name enabling tools; override is explicit and disclosed.
- **Settled / durable / repeatable** ✅ — costs posted once per order; weather state derived from seed/day; retry after drying rebinds and charges once.

## Evidence matrix

| Condition | Effect | Source |
|---|---|---|
| Muddy | wear ×2.5, fuel +0.15 | `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift` (MUD_* constants 163,169) |
| Frozen | wear ×1.6, fuel +0.05 | `machinery.ts` FROZEN_WEAR_MULTIPLIER/FUEL_UPLIFT (165,171) |
| Forced override | extra ×1.5 wear, +0.10 fuel | `machinery.ts` FORCED_WORK_* (173,175) |
| Frozen mid-order | paused | `machinery-system.ts#createMachinerySystem:277–304,318–320` |
| Trafficability gate | two gates (freeze <2 °C, ~95% field capacity) | `lat.md/weather.md` + `soil.ts#isTrafficable`; `work-windows.ts#assessWorkWindow` |
| Moisture forecast to agent | `daysToBaleWindow`, safe band 15–18% | `forage.ts#projectForageWindrows`, `FORAGE_CROPS.alfalfa.safeMoistureBandPct` |

Back to the [pack index](README.md).
