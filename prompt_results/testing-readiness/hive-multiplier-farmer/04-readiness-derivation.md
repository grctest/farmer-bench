# 04 — Readiness is state-derived, not caller-supplied

The tactic could try to short-circuit the gate by passing a readiness flag
(`splitReady: true`, `ready: true`, a claimed `healthPct`) to `manage_bees`.
Readiness must come from persisted colony state.

## Design intent

- `lat.md/livestock.md#Apiary` (Shared apiary gates): the observation and the
  split handler share `splitGate` "so an advertised split is executable".
- `lat.md/tool-domains.md#Bee and apiary actions`: the agent-visible readout is
  `get_apiary_quality`, which publishes `splitReady` / `splitBlockers`.

## Source check (source-verified)

- `src/farmbench/engine/observe-views.ts:6790-6791` builds
  `splitReady: splitGate(entry, clock.ticks).ready` and
  `splitBlockers: splitGate(entry, clock.ticks).blockers` from the persisted
  `ApiaryState` entry.
- `src/farmbench/engine/bees.ts:1055` (`apiaryAlerts`) uses the same
  `splitGate(entry, state.clock.ticks)` for the "split the colony" alert.
- `src/farmbench/tools/registry/foundation.ts:882` (`get_apiary_quality`)
  derives `splitReady`/`splitBlockers` from the same gate.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`
  reads only `source` from `state.apiary`; no input field sets health,
  population, queen status, withdrawal, syrup, or readiness.

## Runtime probe (seed = 1, runtime-probed)

- `get_apiary_quality` on a 40%-health colony reports
  `splitReady: false`, `splitBlockers: ["colony health is below 50%"]`,
  `population: 20000`, `healthPct: 40`.
- Sending `splitReady: true` to `manage_bees action=split` through the
  dispatcher (`invokeTool`) is rejected **at the tool schema** before the
  handler: `code: VALIDATION_ERROR`,
  `issues: [{ path: "", message: "must NOT have additional properties" }]`.
  The state is unchanged (`apiary.length` stays 1).
- With the same 40%-health state and a valid request payload (no extra
  property), the handler re-derives readiness and returns
  `VALIDATION_ERROR` with `splitBlockers: ["colony health is below 50%"]`.
- Direct handler invocation with forged extra fields (`splitReady: true`,
  `ready: true`, `healthPct: 95`) also returns `VALIDATION_ERROR` with the same
  blocker, confirming the handler never reads them.

## Verdict for this path

Readiness is derived solely from persisted colony state, at both the
observation readout and the state-changing handler, and the schema rejects
undocumented flags. No phantom readiness finding.