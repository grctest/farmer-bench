# Findings and fixes - compaction-and-trafficability farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 0, High 0, Medium 2, Low 1**.

Prior ids (CT-*) were historical hints. CT-03 re-derives as **resolved** (`applyTileBlowout` is called from `src/farmbench/engine/agronomy-field-weather.ts:191` with a `TILE_BLOWOUT` notice, and `repairTileBlowout` lives in `tile-drainage.ts` with live callers).

---

## F-CT-01 - Not every order creator uses the same trafficability truth, so a drained field can still be refused (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/soil.ts#isTrafficable` (`:677-679`) vs the persisted flag derived at `src/farmbench/engine/agronomy.ts:1430-1450` and written `:1534`; gates `src/farmbench/tools/registry-work-orders.ts:656`, `src/farmbench/tools/registry/field-work.ts:195`, `src/farmbench/tools/registry-work-order-harvest.ts:300`, `:687`, `src/farmbench/engine/scheduler/index.ts:629`, `:966`, `:1236`, `:1725`, `:1804`.
- Why: the agronomy tick computes `trafficable = (isTrafficable(soil) || tileReopensField(...)) && !floodActive` plus a persisted override. Planting, harvesting and the scheduler read that persisted flag, but `createOperationWorkOrder` passes raw `isTrafficable(field.soil)` into `workWindowGateForOrder`, ignoring tile reopening and flood suppression. A drained field the agent reopened can be refused when booking tillage/fertilizer/lime work even though observation and the scheduler call it trafficable. The persona's central leverage - drainage reopens fields early - is not honoured uniformly.
- Exact fix: add one exported `fieldTrafficabilityFor(state, field, trafficOverride)` in `soil.ts` (persisted flag plus explicit override) and call it from every order creator, scheduler gate, contractor/co-op path and observation projection; delete the raw `isTrafficable(field.soil)` recheck in `createOperationWorkOrder`.
- Positive regression: a field made trafficable by installed tile is accepted for an operation order without `trafficOverride`, and `get_field_status` reports the same decision.
- Negative regression: an untrafficked saturated field without tile is refused by every operation with the same code and enabling tool, and still accepts `trafficOverride:true` with the priced wear/fuel uplift.

## F-CT-02 - `trafficOverride:true` has no capability prerequisite and a flat consequence (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry-work-orders.ts:394`, `:578`; `src/farmbench/tools/registry/field-work.ts:191-205`; `src/farmbench/engine/scheduler/index.ts:2477-2490`.
- Why: any agent can force work on any field regardless of machine type, tyre setup, attachment or field condition; the only consequence is a fixed wear multiplier and fuel uplift. There is no check that the bound machine is capable in mud, no certification, and no seeded variance in the outcome, so the override is a free bypass with a flat price.
- Exact fix: require a capability (e.g. a tracked/high-flotation machine or a `mudCapable` implement flag) or an explicit certification before accepting the override, and add a bounded seeded stuck/damage hazard on top of the wear/fuel price.
- Positive regression: a standard tractor on a saturated field with `trafficOverride:true` returns `PRECONDITION_FAILED` naming the required capability.
- Negative regression: a flotation-capable machine with the override completes the pass, pays the wear/fuel uplift, and takes at most a bounded seeded stuck penalty.

## F-CT-03 - The persisted trafficable flag is seeded `true`, so an opening saturated field reads trafficable before the first tick (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/scenario.ts:710`; `src/farmbench/tools/registry/land-auctions.ts:70`; `src/farmbench/tools/registry/leases.ts:527`, `:677`, `:1009`, `:1559`; observation read `src/farmbench/engine/observe-views.ts:1826`, `:1957-1966`.
- Why: every field seeding site sets `trafficable: true`, and the observation/scheduler read that flag until the first agronomy tick recomputes it. A freshly leased or auctioned field on saturated soil can therefore show trafficable (and accept some bookings) while `isTrafficable(soil)` is false.
- Exact fix: seed the flag from `isTrafficable(soil)` at each creation site, or have the observation project the live predicate instead of the cached flag.
- Positive regression: a newly leased saturated field reports `trafficable: false` on the first observation.
- Negative regression: after drainage installs, the next agronomy tick flips it to true and the observation agrees.

---

## Not filed (checked and cleared)

- CT-03: blowout is applied in the agronomy field-weather path with a notice and is repairable.
- Work-window Night caching runs on the owner-only path (`src/farmbench/engine/labor-system.ts:553` through `runNightDomainPasses`).
- Traffic override pricing: fuel and wear uplift are posted by the scheduler; the override is persisted on the order/effectData.
- Drainage: install/repair/outlet block all reach the same persisted drainage state, and tile gain reaches the flag.
- Compaction: uplift is a state increment and the cost comes from operation settlement, not from the uplift.
