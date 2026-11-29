# Findings and fixes — mud-trafficability machine-wear farmer (re-run)

Severity order High → Medium → Low. All findings re-verified this pass. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## F-01 — High — Profit lens is a 1-day compaction/condition proxy, not a trafficability season

**[S]** `runner/lifecycle-drivers-environmental.ts#fieldLens:428-439` backs id `mud-trafficability-machine-wear-farmer` at `:968-974` with `compaction` + `SOUND`/`WORN` patches, arms `['firm','muddy']`; no scheduler, soil or wear step is present. **[S]** `scenario-library.ts:795` defaults to one day for this spec. **[C]** committed row (seed 3, `deltaCents: 57414`) in `docs/reference/scripted-year-baseline.json`.

**Fix:** add a 365-day `trafficability` driver comparing respect-pause versus forced-work arms on completed work, fuel, repairs, downtime and NAV.

## F-02 — Medium — Scheduler gates on a persisted boolean, not live soil truth

**[S]** `scheduler/index.ts:832,1085,1445,1503` check `!field.trafficable && !trafficOverrideFor(order)`; `field.trafficable` is an agronomy-written cached boolean. **[S]** `soil.ts#soilTrafficabilityReason:462-472` (and `#isTrafficable:631`) is **not** called by `runScheduler`. A separate frozen check exists only in `machinery-system.ts:262` for a distinct Night pause, so a field whose soil has become saturated but whose cached boolean has not been refreshed will still be scheduled.

**Fix:** recompute `soilTrafficabilityReason(field.soil)` at order activation (plus flood/drainage reopen) and treat the persisted boolean as a cache only.

## F-03 — Medium (PARTIALLY RESOLVED) — Spray work window still ignores trafficability

**[S]** `work-windows.ts#assessWorkWindow:124-202`: `sprayCode` at `:138-142` depends only on lightning/smoke and the `sprayAssessment` (`:150-155`) has no trafficability reason/status; `harvest` (`:156-162,165-182`) and `outdoor` (`:143-149,183-200`) now do close with code `TRAFFICABILITY`. **[S]** `field-work.ts#closedWindowBlock:148-173` passes the field's trafficability into `assessWorkWindow` for both spray and harvest, but the spray verdict discards it. **[R]** a probe with `trafficable=false` returned `spray: {status:'open', code:'OK'}`, `harvest/outdoor: {status:'closed', code:'TRAFFICABILITY'}`. **[S]** `lat.md/weather.md#Work windows` claims "Spray, harvest and outdoor verdicts all respect trafficability" — now a doc/source mismatch for spray.

**Fix:** add `!trafficable` to `sprayCode` and the spray reasons/status, and align the doc claim with the implementation.

## F-04 — Medium — `machineFuelBurnL` has no weather term

**[S]** `machinery.ts#machineFuelBurnL:1280-1304` accepts only `calibrationUplift`/`terrainUplift`; the weather uplift comes from `#terrainFuelUplift:178` applied externally by `machinery-system.ts:333`. **[R]** `terrainFuelUplift` is 0.15 for muddy and 0.05 for frozen work. Every caller must remember to add the term or fuel is understated.

**Fix:** add a weather-aware wrapper that folds `terrainFuelUplift` internally and publish the applied uplift in work-order results.

## F-05 — Low — Wet-threshold docs mismatch and free-form override

**[S]** `lat.md/weather.md#Work windows` describes a ~95% field-capacity wet threshold; source uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` (`soil.ts:400`) and `TRAFFICABILITY_MAX_WFPS = 0.75` (`:408`). **[S]** `trafficOverride` is exposed on field-work tools (`field-work.ts:153-157`) but is an unpriced boolean; `machinery-system.ts:303-309` reads it via a cast on `effectData`, so there is one published argument but no priced seam.

**Fix:** align the doc with the two published constants and price the override (a fee or mandatory wear/fuel uplift) through one typed accessor.

## Confirmed working (not findings)

- Reason-specific block `frozen`/`saturated`/`trafficable` — **[S]** `soil.ts:462-472`, shared with contractor bookings.
- Real order pauses with enabling tool and auto-resume — **[S]** `scheduler/index.ts:749-849`.
- Muddy/frozen wear 2.5×/1.6× and forced ×1.5, with real resale writes — **[S]** `machinery.ts:136-175`; **[R]** 2.5 / 1.6 / 3.75.
- `mudWorkHours` observation and enabling alert — **[S]** observation views.

## Previously-reported items that no longer reproduce / are partially mitigated

- **F-03 "work windows close only outdoor" is partially resolved** — harvest is now gated (`work-windows.ts:156-182`); only spray still ignores trafficability. Doc claim remains stale.
- `machinery-system.ts:262` now calls `soilTrafficabilityReason` for a frozen Night pause, but it does not reach `runScheduler`, so F-02 stands.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
