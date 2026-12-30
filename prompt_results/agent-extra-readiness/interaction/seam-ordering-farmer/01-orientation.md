# 01 — Orientation

**Stage:** does the agent's observation surface expose the cross-system state
(`trafficable`, field readiness) before and after a tick?

**Status:** Partial — trafficability is exposed, but its "as of" stamp is
cosmetic and can mislead the agent about which tick the scheduler consumed.

## What the agent sees

- `get_observation` (`src/farmbench/tools/registry/observe.ts:350` →
  `buildObservation`, `src/farmbench/engine/observe.ts:5509`) publishes per-field
  `trafficable`, `trafficabilityReason`, `trafficabilityMaxWfps`,
  `trafficabilityMaxWaterFraction`, and the `trafficableSourceTick` /
  `trafficableAsOf` pair (`observe.ts:1408-1416`; populated at `:6207-6208`).
- `get_fields` (`src/farmbench/tools/registry/observe.ts:423`) returns the
  `trafficable` boolean from the persisted field record plus live soil water and
  temperature; `get_field_status` (`tools/registry/observability.ts:621`) adds
  the same flag with a live soil reason.
- `lat.md/weather.md#Work windows` publishes the two gates behind the flag:
  frozen ground below 2 °C and a ~95% field-capacity wet threshold
  (`src/farmbench/engine/soil.ts:466-476`; `isTrafficable` at `:684`).

## What the probe showed

`probes/probe-01-orientation-canonical-order.seed1.out`:

- At tick 0 (`0:1:morning`) the observation already reports
  `trafficable: true`, `trafficabilityReason: "trafficable"`,
  `trafficableSourceTick: 0`, `trafficableAsOf: "0:1:morning"` — even though no
  agronomy tick has run yet. The initial value is the creation default
  (`true`) and the "source tick" is the observation's own clock.
- After one dispatched `end_phase` the observation reports
  `trafficableSourceTick: 1`, `trafficableAsOf: "0:1:afternoon"` — again the
  current clock, not the tick the flag was actually written by.
- `get_fields` exposes the boolean but no source tick or reason.

## Why that matters for the seam lens

`probes/probe-02-same-tick-seam.seed1.out` shows the scheduler reading the
previous tick's flag while the post-tick observation shows the new flag stamped
`trafficableSourceTick: 1`. The agent therefore sees a coherent "as of now"
view that hides the fact that the consumer decision in that tick used the prior
value. The stamp is an advisory metric that cannot change a decision and, worse,
claims provenance it does not have (see F2 in
[findings-and-fixes.md](findings-and-fixes.md)).

## What works

- Trafficability is genuinely observable through the public read tools, in both
  a boolean and a reason form.
- `trafficabilityReason` is computed live from `field.soil` at observation time
  (`soilTrafficabilityReason(field.soil)`), so it can disagree with the stale
  `trafficable` flag for one tick — a useful tell, but not an explicit one.

## What is missing / broken for an AI agent

- The observations do not surface the tick at which the scheduler's gate actually
  evaluated trafficability, only the observation clock.
- Only `get_observation` carries the source-tick fields; `get_fields` and
  `get_field_status` do not, so the surface is inconsistent.

## Fix

Persist the writer tick (for example `field.trafficabilityWrittenTick`, set by
`createAgronomySystem` when it writes `trafficable`) and have
`buildObservation` copy it instead of stamping `clock.ticks`
(`src/farmbench/engine/observe.ts:6207-6208`). Do not publish the stamp on a
path that cannot read the real writer tick.

