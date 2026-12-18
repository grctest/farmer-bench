# Stage 2 — Wet-window decision

**Lens question:** do `work-windows` and trafficability gate a heavy pass, so driving a
field at field capacity is a real decision with a cost rather than a free action?

## Design intent (docs)

- `lat.md/weather.md#Work windows` — smoke/lightning flags are cached nightly and combined
  with field trafficability into spray/harvest/outdoor statuses; a closed spray or harvest
  window is refused with `WORK_WINDOW_CLOSED` and an enabling tool.
- `lat.md/scheduler.md` — `trafficOverride` lets the scheduler permit forced work on
  untrafficable ground and prices the extra mud wear and fuel into the order, while the
  default gate pauses.
- `lat.md/weather.md#Work windows` — "in the shipped seed profiles non-trafficable days
  are freeze-driven because the wet threshold is rarely reached" (doc-stated reachability
  caveat).
- `lat.md/crops.md#Soil` — `isTrafficable` gates fieldwork.

## Source evidence (source-verified)

- `src/farmbench/engine/work-windows.ts:189-297` `assessWorkWindow` returns
  `spray`/`harvest`/`outdoor` verdicts with codes `LIGHTNING_WINDOW`, `TRAFFICABILITY`,
  `SMOKE_RESTRICTED`, `OK` and an enabling tool (`install_tile` for trafficability, else
  `manage_work_windows`). `:304-329` `workWindowGate` and `:331-354`
  `workWindowOperationForOrder` / `workWindowGateForOrder` map an arbitrary order operation
  to a gate (anything not `spray`/`harvest` becomes `outdoor`).
- `src/farmbench/tools/registry/field-work.ts:187-219` `closedWindowBlock` refuses a
  closed **spray or harvest** window with `PRECONDITION_FAILED` / `code: WORK_WINDOW_CLOSED`
  and the reason code, enabling tool, day and restart delay.
- `src/farmbench/tools/registry-work-order-planting.ts:886-896` refuses planting on an
  untrafficable field with `FIELD_NOT_TRAFFICABLE`; `:672`, `:1421` read/persist
  `trafficOverride`. Harvest has the same gate (`registry-work-order-harvest.ts`).
- `src/farmbench/engine/scheduler/index.ts:587-606` `trafficOverrideFor` /
  `workWindowGateForDispatch`; `:1809-1845` pauses an order whose field is untrafficable
  (or whose window is gated) unless overridden. `:2553-2569` prices an override through
  `forcedWorkWeatherContext`, `workOrderFuelBurnL(..., trafficOverride)` and
  `weatherWearMultiplier`, so the forced pass genuinely burns more fuel and wears the
  machine.
- `src/farmbench/engine/soil.ts:404-412`, `:466-476` — the trafficability gate fires at
  available-water ≥ 0.85 **or** WFPS ≥ 0.75 (frozen below 2 °C).
- `src/farmbench/engine/crop-operations.ts:457-460` and
  `src/farmbench/engine/soil-grading.ts:108-117` — the *compaction* wet branch fires only
  at dynamic WFPS **> 0.85**.

## What works

The default path is a genuine gate: a heavy plant/till order on a field the engine calls
untrafficable is refused at booking and paused at dispatch, with an actionable reason. The
agent can deliberately override, and the override is not free — it posts extra fuel burn
and implement wear. That is the shape of a real wet-window decision.

## What is broken or missing for an AI agent

- **Threshold discontinuity (finding F2):** the trafficability gate closes at WFPS ≥ 0.75,
  but the compaction debit only becomes "wet" above 0.85. In the 0.75–0.85 band the field
  is declared untrafficable yet an overridden pass is priced as *dry* (only the small dry
  weight/pressure terms). The wet +0.15 base and wet uplift appear only by driving into
  near-saturated/ponded soil, which is a cliff, not a smooth marginal cost.
- **Reachability (finding F7):** docs state the shipped seeds rarely reach the wet
  trafficability gate at all; the > 0.85 compaction threshold is strictly higher. Under a
  fixed seed such as `--seed 1` the wet-compaction decision may be effectively
  unobservable, so the agent cannot learn or exercise this edge in a normal run. This pass
  did not re-probe a dispatcher run, so reachability is a static/doc-stated conclusion.
- The `manage_work_windows` seam is optional and canonically absent; a run that does not
  call `enable` gets neutral smoke/lightning reads (`work-windows.ts:76-81`, `:127-141`),
  which is acceptable by design but means the agent must know to enable it.

## How to fix

F2: replace the `wfps > 0.85` binary with a continuous ramp (for example smoothstep
0.70–0.90) and align the compaction onset with the published trafficability ceiling so a
forced pass in the 0.75–0.85 band already accrues wet compaction. F7: select or publish a
wet-regime/saturated-opening scenario (or a seed known to flood) so the wet pass is
reachable, and disclose a wet-window reachability readout.

## Verdict for this stage

**Gated and costed** — functional, but the decision sits behind a threshold mismatch and a
likely-unreachable wet window on shipped seeds.
