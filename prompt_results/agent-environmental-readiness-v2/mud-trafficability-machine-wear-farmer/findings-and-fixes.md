# Findings and fixes — mud trafficability machine wear (re-audit)

Verdict **READY-WITH-GAPS**: the frozen/saturated block is real and dispatch pauses on it,
forced work is priced, and the reason string now reaches the agent. The gaps that remain are
that the work window is only enforced at booking/resume, every operation is folded into the
trafficability-gated `outdoor` class, the documented GDD-on-trafficability gate is absent,
and the wet half of the lens is under-exercised with several divergent wetness thresholds.

**No runtime probe was run in this re-audit** (per operator compute limits: no tests, no check
chain, no season run). Every claim below is static: `[source-verified]` = read in this
checkout, `[committed-artifact]` = committed doc/artifact, `[runtime-probed]` = none,
`[historical]` = CHANGELOG/lat.md past change.

Counts: previous audit 5 findings → **1 resolved, 2 partially resolved, 2 still present**;
**17 new findings** (2 High, 9 Medium, 6 Low). Total open: 21.

## Resolved since previous audit

- **F3 [Medium] Reason string is discarded → RESOLVED (agent-facing).** The reason is now
  derived and published at every read: `get_field_status`
  (`src/farmbench/tools/registry/observability.ts:639`), `get_drainage_status` (`:2510`),
  the per-round field record (`src/farmbench/engine/observe-views.ts:3536`) and the
  environmental derived block (`:2391`). `FieldState` still persists only the boolean, but
  every reader recomputes from persisted soil, so no persisted copy is needed.
  [source-verified]

## Open findings

### High

#### F6 [High] Work-window verdict is never enforced on initial dispatch or active work (new)

- **Where:** `src/farmbench/engine/scheduler/index.ts:969-1002` (active loop) and
  `:1247-1253` (queued loop) vs `:1821, 1923` (resume only).
- **Why:** `workWindowGateForDispatch` is called only on the two resume paths. Active and
  queued orders are gated on `field.trafficable` alone, so smoke/lightning never pause or hold
  them: a spray booked in the morning keeps running through a lightning window, and a queued
  order can start in one. Booking checks (`field-work.ts:385`) cannot cover later phases.
- **Fix:** call `workWindowGateForDispatch` in the active and queued loops; on a closed
  verdict, pause/hold with its enabling tool exactly as the resume path does.
- **Evidence:** [source-verified] (grep of `workWindowGate` call sites).

#### F8 [High] Documented GDD-on-trafficability gate is absent from the crop tick (new)

- **Where:** `src/farmbench/engine/agronomy.ts:1376-1392` (`cropGdd`),
  `src/farmbench/engine/crop-completion.ts:1848-1903` (`advanceFieldCrop` →
  `advanceCropStandTick`); `crop-zones.ts` and `phenology.ts` have no trafficability check.
- **Why:** `lat.md/crops.md:48` states "GDD accrues only while the seedbed is trafficable and
  the thermal gate is open". The code zeroes GDD only for no stand or a frost event, then
  computes `quarterlyCropGdd` before trafficability is resolved (`agronomy.ts:1458-1472`).
  Frozen or waterlogged days therefore bank heat units and grow the stand, so waiting for fit
  has no development cost and the mud/frost consequence chain is weaker than documented.
- **Fix:** pass the settled `trafficable` value (or `soilTrafficabilityReason(soil)`) into the
  `cropGdd` calculation and zero/scale it when blocked; add a unit test that a frozen or
  saturated day accrues no stand GDD.
- **Evidence:** [source-verified] against the lat.md contract.

### Medium

#### F1 [Medium] Work-window mapping was narrow; it is now universal but only enforced at booking/resume (carried; partially resolved)

- **Where:** `src/farmbench/engine/work-windows.ts:331-338`
  (`workWindowOperationForOrder`), `src/farmbench/tools/registry-work-orders.ts:1058-1074`,
  `src/farmbench/engine/scheduler/index.ts:1821, 1923`.
- **Why:** the previous audit found that only spray and harvest mapped to a window verdict.
  Now every operation maps (non-spray/harvest to `outdoor`) and `createOperationWorkOrder`
  gates on live soil truth, so the mapping half is fixed. The enforcement half is not:
  the verdict is not consulted on initial dispatch or active work (F6), and several order
  creators still bypass it (`fertilise_field`, `apply_lime`, `terminate_crop`,
  `irrigate_field`, `winterise_irrigation`). The prompt's caveat that "createWorkOrder still
  maps only spray/harvest" is stale for this checkout.
- **Fix:** finish the enforcement (F6) and route every field-work creator through one shared
  window gate.
- **Evidence:** [source-verified].

#### F2 [Medium] Scheduler gates on a cached boolean (carried; previously High, still present)

- **Where:** `src/farmbench/engine/scheduler/index.ts:604` (`field?.trafficable ?? true`),
  `:971, 1249, 1811, 1889`.
- **Why:** dispatch never re-evaluates `isTrafficable(field.soil)`; it trusts the flag written
  by the previous agronomy tick (scheduler runs before agronomy in `CANONICAL_SYSTEM_ORDER`,
  `tick.ts:26-40`). Staleness is bounded to one phase and the machinery tick pauses frozen
  work as a backstop (`machinery-system.ts:287-304`), which is why this re-audit rates it
  Medium rather than High.
- **Fix:** re-evaluate `isTrafficable(field.soil)` (plus the drainage reopen and flood check
  used by agronomy) at dispatch and keep the persisted flag for reporting.
- **Evidence:** [source-verified].

#### F7 [Medium] Every non-spray/harvest operation is trafficability-gated, including non-soil work (new)

- **Where:** `src/farmbench/engine/work-windows.ts:331-338`
  (`workWindowOperationForOrder`), `:228-234, 278-295` (`outdoor` verdict);
  `src/farmbench/tools/registry-work-orders.ts:1058-1074`.
- **Why:** the mapping sends `construct`, `haul`, `transport_machine`, `unload_grain`,
  `verify_field`, `milking`, `store_grain` and `draw_grain` (`WORK_ORDER_OPERATIONS`,
  `scheduler/work-orders.ts:71-101`) to `outdoor`, which closes on trafficability. On frozen
  ground `createOperationWorkOrder` refuses them all (e.g. hauling grain or building a
  structure in winter) unless the caller forces with `trafficOverride`, which then applies a
  mud/frozen wear uplift to a pass that never contacts soil. Dedicated tools exist for most of
  these actions, which is why this is Medium rather than High.
- **Fix:** map non-soil operations to a verdict class without the trafficability leg (or
  only apply the field gate when the operation names a soil-contacting effect).
- **Evidence:** [source-verified].

#### F10 [Medium] Work-window readouts misreport the spray verdict (new)

- **Where:** `src/farmbench/engine/observe-views.ts:2254, 2387, 3720`;
  `src/farmbench/tools/registry/observability.ts:2395, 2831`;
  `src/farmbench/tools/registry/work-windows.ts` `read`; default at
  `work-windows.ts:200` (`sprayTrafficable ?? true`).
- **Why:** callers pass the field flag as the positional `trafficable` argument but not as
  `sprayTrafficable`, so the spray verdict checks only smoke/lightning. On an untrafficable
  field the observation/readout says spray is open while `spray_field`'s booking gate
  (`field-work.ts:196-205`) refuses it.
- **Fix:** pass `{ sprayTrafficable: trafficable }` (and the event window) in every
  `assessWorkWindow` readout, or make `sprayTrafficable` default to the `trafficable`
  argument instead of `true`.
- **Evidence:** [source-verified].

#### F11 [Medium] Manual resume/activation and the Night resume plan are trafficability-blind (new)

- **Where:** `src/farmbench/tools/registry/scheduler.ts:409` (`activate_work_order`), `:1227`
  (`get_work_order_resume`), `:1390` (`resume_work_order`), `:1492`
  (`get_night_resume_plan`) → `resumeContextFor` `:1545-1568` →
  `workWindowGate(state, 'outdoor')` with `trafficable` default `true`
  (`work-windows.ts:191, 304-329`).
- **Why:** the TRAFFICABILITY hold in `autoResumeDecision` (`carry-over.ts:665-691`) cannot
  fire on these paths even when `field.trafficable` is false. The tool reports the order
  resumed; the next dispatch tick pauses it again. The readout and the decision disagree.
- **Fix:** pass `field?.trafficable ?? true` into the `workWindowGate` call in
  `resumeContextFor`, and add a `trafficable` key to the resume-condition vocabulary
  (`carry-over.ts:125-132`).
- **Evidence:** [source-verified].

#### F9 [Medium] Four different wetness thresholds define "too wet" (new)

- **Where:** `src/farmbench/engine/soil.ts:404, 412` (PAW 0.85 / WFPS 0.75);
  `src/farmbench/engine/tile-drainage.ts:412` (0.95 of available span);
  `src/farmbench/engine/machinery.ts:159` (`waterMm/fieldCapacityMm` 0.85);
  `src/farmbench/engine/soil-grading.ts:108` and `crop-operations.ts:459` (WFPS 0.85);
  `lat.md/weather.md:80` ("~95% field-capacity wet threshold").
- **Why:** the same physical concept is priced by four independent numbers. For loam
  (FC 200, WP 80) the traffic gate blocks at 182 mm while mud wear starts at 170 mm, and the
  doc's 95%-of-capacity description matches none of them. An agent cannot reason about "too
  wet" from one number.
- **Fix:** export one `fieldWetnessVerdict(soil)` authority in `soil.ts` and use it in the
  gate, wear, tile reopen and compaction; update `lat.md/weather.md` to the real threshold
  and register it as a provisional constant.
- **Evidence:** [source-verified].

#### F12 [Medium] Mud/cold wear constants are unregistered and the seasonal swing is 8× (new)

- **Where:** `src/farmbench/engine/machinery.ts:158-175` (`MUD_WEAR_MULTIPLIER` 2.5,
  `FROZEN_WEAR_MULTIPLIER` 1.6, `COLD_WEAR_MULTIPLIER` 4, the literal `0.5` at
  `machinery-system.ts:439`), `machinery.ts:276-279` (5-point cap).
- **Why:** none of these appears in `PROVISIONAL_REGISTER`, `SOURCE_REGISTER` or
  `CALIBRATION_BANDS` (grep). The non-freezing base is `0.5` against `COLD_WEAR_MULTIPLIER` 4,
  an 8× wear swing between summer and freezing weather from one magic literal plus one
  exported constant, and the 5-point cap clips the 9.6× combined multiplier on ordinary
  multi-hour passes.
- **Fix:** name the non-freezing base constant, tag all wear/traffic values in the
  provisional register with a calibration band, and re-check the cap against a full-day pass.
- **Evidence:** [source-verified].

#### F13 [Medium] Wear attribution fields are wrong or dead (new)

- **Where:** `src/farmbench/engine/machinery.ts:286-293`;
  `src/farmbench/engine/machinery-system.ts:197-199, 499, 523`.
- **Why:** `mudWorkHours` increments whenever `weatherMultiplier > 1` (frozen-only and
  forced-only work included), so the alert "mud-work hours … check trafficability"
  (`observe-alerts.ts:1687-1694`) misattributes frozen work. `weatherWearDeltaPct` is a
  condition-point delta times 10,000, not a percent. `MachineWeatherContext.trafficabilityReason`
  is written but never read, and `appliedWearMultiplier` is written but never read.
- **Fix:** split counters by cause (`mudHours`, `frozenHours`, `forcedHours`), publish the
  actual applied multiplier, scale percentage fields by 100, and delete or consume the dead
  fields.
- **Evidence:** [source-verified] (grep of readers).

#### F4 [Medium] Uplift constants are private and cash uplift only applies to forced orders (carried; partially resolved)

- **Where:** `src/farmbench/engine/machinery.ts:158-175`;
  `src/farmbench/engine/scheduler/index.ts:2553-2569`.
- **Why:** the soil-driven uplift now applies to *condition* wear on every pass
  (`machinery-system.ts:360-366, 497-528`), which fixes half of the previous finding. But the
  constants (except `COLD_WEAR_MULTIPLIER`) are still private, no readout quotes them, and
  the scheduler's cash wear posting still only builds a weather context for forced orders
  (`:2553`), so a wet-but-trafficable pass loses condition without the matching ledger cost.
- **Fix:** export and publish the constants with a projected cents/wear quote on
  `get_action_capacity`, and pass the soil context into `postWorkOrderCosts` for every pass.
- **Evidence:** [source-verified].

#### F14 [Medium] The committed mud lens's machine-wear arm is inert (new)

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1053-1059`
  (`fieldLens('mud-trafficability-machine-wear-farmer', 'field.compaction + machine wear',
  { compaction: 0, ...SOUND }, { compaction: 0.95, ...WORN }, ...)`), with `SOUND`/`WORN`
  at `:772-773` and `patchFirstField` at `:258-267`.
- **Why:** `SOUND`/`WORN` carry `condition` and `resaleValueCents`, which are machine fields. `fieldLens` spreads them onto a *field*, and `FieldState` has neither member
  (`state/field-state.ts:33-120`) and no reader prices a field `condition`. Only
  `compaction` moves NAV, so the lens named after machine wear prices no machine wear.
- **Fix:** compose the lens from `fieldTransform(compaction)` plus `machineTransform(SOUND|WORN)`
  (or relabel the seam to `field.compaction` only) and regenerate the reference artifact.
- **Evidence:** [source-verified] source + [committed-artifact] the recorded entry
  (`docs/reference/scripted-year-baseline.json`, `deltaCents: 57414`, `pass: true`, seed 3).

#### F15 [Medium] Zone-level trafficability is ignored (new)

- **Where:** `src/farmbench/engine/agronomy.ts:1458-1472` (field soil only);
  `src/farmbench/engine/scheduler/index.ts` zone dispatch; `machinery-system.ts:159-202`
  (field soil for wear).
- **Why:** realism runs carry live `zoneSoils`, but there is no per-zone trafficable state and
  no zone-scoped order gate. A wet zone inside a trafficable field is worked and worn at the
  field mean, even though zone soils are the settlement truth for zoned crops
  (`advanceAllZones`).
- **Fix:** derive a per-zone trafficability verdict from `zoneSoils` and gate zone-scoped
  orders and wear on the selected zones.
- **Evidence:** [source-verified].

#### F16 [Medium] Work-order fuel and wear settle on two unreconciled channels (new, adjacent to lens)

- **Where:** `src/farmbench/engine/scheduler/index.ts:2159-2196` (wear cash to `repairs`,
  fuel expense), `src/farmbench/engine/machinery.ts:1345-1375` (`fuel`/`inventory` posting),
  `src/farmbench/engine/machinery-system.ts:402-408, 497-528` (tank draw + condition loss),
  `src/farmbench/tools/registry/machinery-logistics.ts:1079-1097` (refuel books
  `fuel_expense`/`inventory`).
- **Why:** the same progressed hours both lower machine condition and book a repairs cash
  expense, and the same litres are expensed at refuel and again at burn while the tank is
  drawn separately. No reconciliation between the channels was found. This is a static
  inference, not a measured net effect, and it is not traffic-specific.
- **Fix:** pick one recognition point for fuel (purchase or consumption) and one for wear
  (cash accrual or condition), reconcile tank/inventory/expense in an invariant, and add a
  replay probe.
- **Evidence:** [source-verified] code paths; net effect unproven without a run.

#### F5 [Medium] No paired wait-vs-force lens (carried; still present)

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the only mud entry (`mud-trafficability-machine-wear-farmer`) compares firm
  versus muddy openings on a one-day NAV proxy; no lens prices waiting for fit against forcing
  the pass, and the harness defaults to a one-day horizon (`scenario-library.ts:896-915`).
- **Fix:** add a `traffic_wait`/`traffic_force` pair with a saturated-soil opening transform,
  a multi-day horizon and a NAV metric; publish fuel, wear and yield deltas.
- **Evidence:** [source-verified] registry + [committed-artifact] baseline.

### Low

#### F17 [Low] `field.trafficOverride` is read but never written (new)

- **Where:** `src/farmbench/engine/agronomy.ts:1471`, `state/field-state.ts:46`.
- **Why:** no tool, scenario or runner sets the field-level override; only per-order
  `trafficOverride` exists. The branch is unreachable except by hand-edited state.
- **Fix:** remove the field-level branch, or expose it on a field tool.
- **Evidence:** [source-verified] (grep over `src/`).

#### F18 [Low] `install_tile` is named as the enabling tool for frozen ground (new)

- **Where:** `src/farmbench/engine/work-windows.ts:249, 274, 292`.
- **Why:** any TRAFFICABILITY verdict names `install_tile`, but drainage cannot thaw frozen
  ground; the agent is pointed at an irrelevant tool. The reason string is available at the
  call sites but not passed.
- **Fix:** name `advance_one_day`/`get_field_status` when `soilTrafficabilityReason` is
  `frozen`, and `install_tile` only when saturated.
- **Evidence:** [source-verified].

#### F19 [Low] `predictedClearTick` is not a usable forecast (new)

- **Where:** `src/farmbench/tools/registry/scheduler.ts:146-185`,
  `src/farmbench/engine/scheduler/carry-over.ts:506-530`.
- **Why:** the forecast holds soil temperature and only adds precipitation (no ET or
  drainage), and it returns the 0–6 array index as `tick`, not an absolute tick. A paused
  order with no resume conditions reports tick 0 as "clear" immediately.
- **Fix:** integrate the soil-water budget and return absolute ticks, or remove the field
  until it is honest.
- **Evidence:** [source-verified].

#### F20 [Low] `trafficableSourceTick` is stamped at read time (new)

- **Where:** `src/farmbench/engine/observe.ts:4439-4440` (doc at `:1038-1041`).
- **Why:** it claims to be the tick of the agronomy pass that wrote the flag, but it is the
  current clock; `FieldState` persists no source tick, so a mid-phase read is off by one and
  a restored state cannot know the true write tick.
- **Fix:** persist the source tick on the field when agronomy writes the flag, or rename the
  fields to observation time.
- **Evidence:** [source-verified].

#### F21 [Low] Contradictory `trafficable`/`trafficabilityReason` pairs are unexplained (new)

- **Where:** `src/farmbench/engine/agronomy.ts:1447-1472`,
  `src/farmbench/tools/registry/observability.ts:588, 639`.
- **Why:** `trafficable: true` with `reason: 'saturated'` (tile-reopen or field override) and
  `trafficable: false` with `reason: 'trafficable'` (active flood) are both possible; the
  tool publishes neither the deciding input nor `trafficOverride`.
- **Fix:** publish `trafficableBecause` and the active flood/override flags beside the flag.
- **Evidence:** [source-verified].

#### F22 [Low] `trafficOverride` is accepted only on some operations (new)

- **Where:** `src/farmbench/tools/registry/field-work.ts` (spray `:385`, harvest `:683`);
  `registry-work-orders.ts:830, 1279`; `registry-work-order-planting.ts:672`;
  `registry-work-order-harvest.ts:239`.
- **Why:** plant/harvest/generic operations can force a pass, but `spray_field`,
  `fertilise_field`, `apply_lime`, `terminate_crop` and `irrigate_field` have no override, so
  an agent cannot choose to accept the extra wear/fuel for those operations even though the
  dispatch gate pauses them all the same.
- **Fix:** accept and stamp `trafficOverride` consistently across field-work verbs (or
  refuse it consistently), and echo it when ignored.
- **Evidence:** [source-verified].
