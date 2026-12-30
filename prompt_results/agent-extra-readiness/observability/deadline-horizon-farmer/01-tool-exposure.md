# 01 — Tool exposure

## Scope

Is the observe tool registered, routed by the dispatcher and callable from a
fixed-seed run (and is the obligations read tool that the deadline rows name
also live)?

## What the docs promise

- `lat.md/tools.md#Observations` — `src/farmbench/engine/observe.ts#buildObservation`
  projects deadlines (with `Observation.deadlines`) into one `Observation`.
- `lat.md/tools.md#Tool registry` — the registry declares what exists, the
  dispatcher decides what is allowed now, and observations decide what the agent
  sees.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — `get_upcoming_obligations`
  aggregates payables through `upcomingObligationItems` and the same items feed
  `Observation.cashFlow`.

## What the code does (source-verified)

- `src/farmbench/tools/registry/observe.ts` — `observeToolEntries` registers
  `get_observation` at order 0, domain `observe`, phase `*`; it calls
  `buildObservation(state, ...)` and returns `deadlines` inside the view.
- `src/farmbench/tools/registry/finance.ts` (tool entry order 26.5) registers
  `get_upcoming_obligations` at phase `*`, read-only; it returns
  `upcomingObligationItems(state, requested)` plus `deadlines` via
  `upcomingNamedDeadlines(state, requested)`.
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` is the immutable superset;
  `providerVisibleTools` hides placeholders, and both tools are non-placeholder.
- `src/farmbench/runner/dispatcher.ts#invokeTool` is the only route from a
  provider call to the handler; there is no alternative observe seam.

Live-caller chain:

`get_observation` (registry) → `dispatcher.invokeTool` → `observeToolEntries`
handler → `observe.ts#buildObservation` → `observe-views.ts` deadline assembly →
`observe-alerts.ts#namedDeadlines` / `obligationDeadline` / `scheduledDeadline`.

## Probe evidence (`--seed 1`)

`probes/probe-01-tool-exposure.seed1.ts` (output `probe-01-tool-exposure.seed1.out`):

- `findTool('get_observation') === true`, `findTool('get_upcoming_obligations') === true`;
  both are in `providerVisibleTools()`.
- Dispatched from a fresh seed-1 session:
  - `get_observation` → `ok: true`, `code: "OK"`, `deadlines` is an array with 7
    rows on day 1.
  - `get_upcoming_obligations` → `ok: true`, `code: "OK"`, returning the expected
    keys (`items`, `totalCents`, `overdueCents`, `horizonDays`, `deadlines`,
    `planningDeadlines`, ...).

## Verdict

**Pass.** Both tools are exposed, provider-visible, phase-`*`, and callable
through the dispatcher from a fixed-seed run. The deadline slice is genuinely
observable state, not an operator-only view.

