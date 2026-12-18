# Stage 1 — Orientation

**Question:** before and after a tick, do the public observation tools surface the
cross-system state the agent relies on — specifically field trafficability and
field readiness — with a trustworthy as-of stamp?

**Verdict: partially.** The state is exposed on every phase and the schema can
express the relevant keys, but the freshness stamp is taken from the observation
read clock rather than the agronomy write tick, and one field row mixes a cached
flag with a live soil-derived reason.

## Design intent (lat.md, non-test docs)

- `lat.md/tools.md#Observations` — `buildObservation` projects fields, work
  orders, alerts and deadlines into one `Observation`; the provider loop rebuilds
  it per round.
- `lat.md/weather.md#Work windows` — trafficability is a work gate with two
  gates in `soil.ts#isTrafficable` (frozen below 2 °C and a wet threshold);
  `assessWorkWindow` combines smoke, lightning and field trafficability and
  `workWindowGate` returns an actionable code.
- `lat.md/simulation.md#Phase clock` — observation reads happen in morning /
  afternoon / evening; night is non-interactive.

## Source-verified trace (file/symbol + live caller)

1. `src/farmbench/engine/observe.ts#buildObservation` (4013–4017) sets
   `const { clock } = state.clock`. Field rows are projected by
   `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (3329–3349),
   line 3339: `trafficable: field.trafficable`. Live callers of
   `buildObservation`: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
   (338), `src/farmbench/runner/play.ts` (176),
   `src/farmbench/runner/delegation.ts` (123),
   `src/_elysia/app/src/sessions/observation.ts` (5475). So the agent sees the
   flag in every phase through the observed tool surface.
2. `observe.ts:4439–4440` stamps `trafficableSourceTick: clock.ticks` and
   `trafficableAsOf: '${yearIndex}:${day}:${phase}'` from that read clock. The
   declared type comment at `observe.ts:1038–1041` calls this "Tick of the
   agronomy pass that last wrote `trafficable`" — which is not what the code
   does. The value itself was written by
   `src/farmbench/engine/agronomy.ts#createAgronomySystem` at line 1562 using
   `context.completedClock` (the pre-advance clock).
3. `src/farmbench/tools/registry/observability.ts#getFieldStatus` publishes
   `trafficable: field.trafficable` (588) and, in the same row,
   `trafficabilityReason: soilTrafficabilityReason(field.soil)` (639). The
   former is the agronomy-written cached flag; the latter is re-derived live
   from soil by `src/farmbench/engine/soil.ts#soilTrafficabilityReason`
   (465–475). `assessWorkWindow(state, field.trafficable)` is also called here
   (2395) and at 2831, and in `engine/observe-views.ts` (2387, 3720).
4. Enabling input surface: `src/farmbench/tools/input-schema-fallbacks.ts#
   fallbackArgKeysFor` (1401), `#toolArgSchema` (1841) and `#handlerArgSurfaceFor`
   (680) include `trafficable`, `trafficOverride`, `trafficabilityZeroTicks`.
   Live callers: `tools/registry.ts` (436, 747, 771) and
   `runner/tool-validation.ts` (145, 200–201). The agent can express these
   arguments; they are not phantom schema keys.

## What works

- Trafficability is observable before and after every tick through `observation`
  fields and the `get_field_status` / `manage_work_windows` reads.
- Work-window verdicts carry actionable enabling tools (`install_tile`,
  `manage_work_windows`) from `work-windows.ts#assessWorkWindow` (189–297).

## What is broken / missing for an agent

- **F2 (Medium):** the as-of stamp is the observation time, not the write tick,
  so an agent cannot detect that the flag is one phase old.
- **F3 (Medium):** one field row can show `trafficable: true` (cached) next to a
  live `trafficabilityReason` of `wet`/`frozen` — contradictory cross-system
  truth with no label telling the agent which to trust.
- No persisted provenance exists on `FieldState` (`state/field-state.ts:45` is a
  bare boolean), so the agent has no state-level source to read.

## Fixes

See [F2 and F3 in findings-and-fixes.md](findings-and-fixes.md). In short: persist
the agronomy write tick beside `field.trafficable` and publish that stamp; derive
the observation flag and its reason from one read-time authority.
