# Path: observation and pre-overflow warnings

Scope: whether `buildObservation` warns the agent before the pit overflows, not
only after. Docs: `lat.md/environmental-systems.md#Manure storage and
valorization`, `lat.md/environmental-systems.md#Waste handling`.

## What the observation carries today

`manureReadinessObservation` (`src/farmbench/engine/observe.ts:3228`) is folded
into `buildObservation` (`:3347`, `:3672`). For each facility it publishes:

- `fillPct` (`:3253-3257`),
- `daysToFull` (`:3258`),
- the `manage_manure` enabling tool (`:3259`).

It also publishes MMP cadence and application records (`:3245-3267`).

`daysToFull` is a real forward-looking signal: it divides remaining headroom by
the projected daily fill (`src/farmbench/engine/manure-storage.ts:703-721`),
using the pool delta and falling back to `dailyManureKg` when the pool is
already reconciled (`:713-714`).

## What exists but is not wired into the observation

`manureAlerts` (`src/farmbench/engine/manure-storage.ts:1168`) produces:

- `manure:full:<id>` near-capacity alerts at >= 80% fill or <= 7 days to full
  (`:1184-1195`),
- `manure:unsafe_freeboard:<id>` when the freeboard safety helper fails at 10%
  of capacity (`:1198-1212`),
- reconciliation, MMP-overdue and compost turn/cure alerts (`:1214-1266`).

It is called only by the `manage_manure action=status` handler
(`src/farmbench/tools/registry/manure-storage.ts:125`); `grep` finds no call in
`src/farmbench/engine/observe.ts` or `src/farmbench/engine/observe-alerts.ts`.

## After-the-fact path

The Night overflow handler appends a `MANURE_OVERFLOW` notice
(`src/farmbench/engine/manure-storage.ts:599-615`) and the notice code maps to
`manage_manure` (`src/farmbench/engine/observe-alerts.ts:3906`). That is the
only overflow-specific signal in the observation stream, and it fires after the
charge has already posted.

## Finding F2 (medium)

`buildObservation` never calls `manureAlerts`, so the explicit freeboard
warning and the near-capacity alert are absent from the observation stream; the
agent must call `manage_manure action=status` to see them. The numeric
`fillPct`/`daysToFull` fields are a partial mitigation, but the prompt asks for
a warning *before* overflow and the dedicated safety view is not wired.
Suggested fix: append `manureAlerts(state)` to the observation alert tail in
`src/farmbench/engine/observe.ts` (the alert objects already carry stable
`manure:*` ids and an `enablingTool`), or map the
`manure:unsafe_freeboard`/`manure:full` alert ids into `observe-alerts` with
`enablingTool: 'manage_manure'`.

Runtime behaviour not re-probed.
