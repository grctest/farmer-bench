# Stage 3: Best and worst field and weather conditions

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_observation`, `get_weather_forecast`, `get_spray_stop_status`, `manage_work_windows`, `spray_field` with `trafficOverride` |
| Reachable | PASS | work-window and trafficability gates refuse a closed field; `trafficOverride` is a priced explicit choice |
| Executed | PASS | `workWindowGate`, `soilTrafficabilityReason`, `weatherWearMultiplier`, `terrainFuelUplift`, `workWeatherContext` are live in field-work/scheduler/machinery |
| Effective | PASS | wear and fuel multipliers change real condition and cash; wind/humidity/forecast bands reach the agent |
| Observable and recoverable | PASS | `WORK_WINDOW_CLOSED` / `TRAFFICABILITY` with enabling tools; drift decision published |
| Settled and durable | PASS | mud-hours and `weatherWearDeltaPct` stamped; post-invoke invariants |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `manage_work_windows` (`enable`/`read`, accepts `fieldId`), `get_weather_forecast`, `get_spray_stop_status`, `spray_field` (optional `trafficOverride`, wind/rain stop-rule ticket fields), `activate_work_order`.
- **Registration / availability:** work-window tool at order 108.0 in `field-work.ts#fieldWorkToolEntries`; observation tools are phase `'*'`.
- **Handler / engine:** `lat.md/weather.md` maps the live gates: `work-windows.ts#assessWorkWindow` emits `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`TRAFFICABILITY`/`OK`, and `workWindowGate` returns the cached day so order owners can refuse with an actionable reason. `field-work.ts#fieldWorkToolEntries` refuses a closed spray window with `WORK_WINDOW_CLOSED` and reason codes. `soil.ts#isTrafficable` gates frozen (<2 °C) and ~95% field-capacity wet states. `machinery-system.ts#createMachinerySystem` pauses a field that freezes after an order was created (lines 275–304) unless `trafficOverride`.
- **Wear/fuel multipliers:** `machinery.ts#weatherWearMultiplier` (179–202): mud ×2.5, frozen ×1.6, forced (`trafficOverride`) ×1.5; `terrainFuelUplift` (204–224): mud 0.15, frozen 0.05, forced +0.10. `applyMachineWear` uses the multiplier (line 270) and stamps `mudWorkHours`/`weatherWearDeltaPct` (286–293). Cold-season `wearFactor` is `COLD_WEAR_MULTIPLIER = 4` versus 0.5 mild (`machinery-system.ts`, lines 438–440).
- **Scheduler/Night:** `scheduler/index.ts#postWorkOrderCosts` and `machinery-system.ts` apply weather-aware wear/fuel; cold/wet notices posted once.
- **Persistence/invariants:** `machine.mudWorkHours`, order `trafficOverride`, field soil state; invariants check bounds.
- **Observation:** `buildObservation` publishes field `weatherOutlook` as p10/p50/p90 bands (`observe.ts`, line 688, 1370), `sprayStop.driftDecision` (1372–1377) and the label-gate inputs including `distanceToSensitiveM`, `bufferM`, REI/plant-back days (lines 432–455). Wind, humidity and leaf-wetness are published on field/weather views (`observe.ts`, line 1241 `leafWetnessHours`).
- **Settlement:** forced work posts extra mud wear/fuel; drift complaints price neighbour liability via `crop-interventions.ts#applySprayDriftComplaints` (live caller in `crop-operations.ts`, line 1251).

## Entity-specific checks

- Best window (calm, dry, cool, trafficable) is observable pre-commit; worst window (high wind toward neighbours, inversion, rain, flowering + hives, muddy) is refused or priced.
- `sprayDriftDecision` is live in `field-work.ts` (line 392) and `observe-views.ts` (line 3721); drift notices change real decisions rather than being decorative.

## Findings

- No stage-specific open finding (the RTK residual is tracked in stage 4 and `findings-and-fixes.md`).

Back to the [pack index](README.md).
