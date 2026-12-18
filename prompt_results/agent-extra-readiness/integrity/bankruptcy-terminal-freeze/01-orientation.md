# Stage 1 — Orientation: does the agent see a terminal/bankrupt status?

Status: **PARTIAL**

## What the design documents promise

- `lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth and "bankruptcy forces the liquidation basis"; `isBankrupt` "gates bankrupt-state behavior across snapshots and the dispatcher".
- `lat.md/finance.md#Obligations, tax, and bankruptcy`: `bankruptcyReason` is "the authoritative terminal failure check that snapshots, dispatcher, and scoring all share"; `get_insolvency_status` "publishes that reason together with the forced-basis liquidation order, recovery, discharge and remaining debt".
- `lat.md/runner-internals.md#Failure classification` / `#Guards, limits, and validation`: "Terminated runs still allow `reflect` and `get_*` reads so audits keep working."

So the intended orientation surface is: a forced-basis NAV, an explicit terminal reason, and a tool list that visibly drops mutations but keeps reads and `reflect`.

## What the code actually does

### 1. The tool list does drop mutations

`availableTools` (`src/farmbench/runner/dispatcher.ts:1718-1747`) filters the session tool list through
`isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts:17-24`) whenever `isBankrupt(session.run.state)`.
`providerToolsForSession` (`src/farmbench/providers/prompt.ts:1070-1088`) is built from that same list, so a bankrupt
agent is offered only read-only tools and `reflect`. This part works.

### 2. The NAV is forced but unlabeled

`Observation.finance.navCents` is computed by `buildObservation` (`src/farmbench/engine/observe.ts:4391-4401`) as
`terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`. `terminalNavCents`
(`src/farmbench/engine/state/nav.ts:71-76`) delegates to `assessNavAcrossStates` → `scoreFarmRun`, which overrides a
caller-supplied `completed` when bankrupt (`src/farmbench/engine/scoring.ts:1297-1300`). The number is therefore the
forced-liquidation mark, but the observation publishes no `navBasis` field beside it (the `Observation.finance` shape is
declared at `src/farmbench/engine/observe.ts:2806-2818`). The snapshot carries the basis; the observation does not.

### 3. There is no bankruptcy reason or alert in the observation

No symbol in `src/farmbench/engine/` writes a bankruptcy alert or notice. The only terminal signal in the observation is
`forcedWindowDeadline` (`src/farmbench/engine/scoring.ts:1831-1877`), appended to `deadlines` in
`buildObservation` (`src/farmbench/engine/observe.ts:4287-4307`). Its payload is a haircut amount and an enabling tool,
not the reason. `finance.navCents` gives no basis label, so the agent cannot tell a forced mark from a holding mark by
reading the observation.

### 4. The one terminal deadline can be truncated out of the prompt

`publishedDeadlines` is built as `[...deadlines, ...forcedDeadline]` (`src/farmbench/engine/observe.ts:4304-4307`),
*after* the ordinary deadlines were already sorted by `daysUntil` (`src/farmbench/engine/observe-views.ts:5148-5150`).
The provider prompt then keeps only the first eight: `observation.deadlines.slice(0, 8)` (`src/farmbench/providers/prompt.ts:464`).
A busy farm with eight or more deadlines therefore drops the forced-window entry from the model's prompt entirely, even
though its `daysUntil` is 0.

### 5. The explicit terminal view exists, but the agent must know to ask

`get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1775-1820`) is registered `phase: '*'`, `readOnly: true`,
and remains callable after termination (covered by `tests/unit/runner/bankruptcy-gate.test.ts:36-50`). It is the only
place that prints the reason. Nothing in the prompt or observation tells the agent that the run is terminal or that this
tool is the explanation.

## What works, what is broken

- **Works:** terminal filtering of the tool surface; forced-basis NAV in the observation; `get_insolvency_status` remains callable and reports the reason.
- **Broken/partial:** no pushed terminal status or reason; no basis label; the sole terminal deadline can be truncated; the agent must infer termination from missing tools.

## Findings

- **BT-07 (Medium)** — bankruptcy is not surfaced in the observation/prompt; the forced deadline is appended last and truncated at eight; `navCents` carries no basis.

## Fix

Add one authority-backed terminal block to the observation, for example:

```ts
// src/farmbench/engine/observe.ts (finance view)
finance: {
  ...,
  navCents: ...,
  navBasis: isBankrupt(state) ? 'forced' : 'holding',
  bankruptcyReason: bankruptcyReason(state), // null while solvent
}
```

and emit a high-severity alert when `bankruptcyReason(state) !== null`, so the reason reaches the alert ranking rather
than the truncatable deadline list. Insert `forcedDeadline` into the sorted deadline array (or `unshift` it) instead of
appending it. Keep `get_insolvency_status` as the detailed view.
