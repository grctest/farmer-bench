# Stage 5 — Alerts

Do alerts leak fidelity-derived values or hidden canonical truth?

## What each level does to `Observation.alerts`

- `full`: untouched (`runner/observability.ts:190`).
- `noisy`: `ambiguousAlerts` may append one synthetic alert
  (`id: 'observability:ambiguous-alert'`, medium severity, no enabling tool)
  (`observability.ts:163-178`). It is clearly synthetic and carries no canonical id or
  value; it is a view-only addition.
- `delayed`: keeps alerts with `expiresAtTick === undefined` **or**
  `expiresAtTick <= observation.tick` (`observability.ts:226-230`). Live alerts (expiry in
  the future) are removed; expired and never-expiring alerts remain.
- `missing`: `alerts` is not in the four filtered groups of `applyObservability`
  (`fields`, `herds`, `workOrders`, `notices`), so the main observation keeps all alerts.

## Assessment

- **No hidden canonical truth is added.** The transform only removes alerts or adds the
  synthetic ambiguity alert; it never rewrites an alert message with a raw state value.
- **F1 (delayed inversion):** hiding live alerts while keeping expired ones is dangerous
  for an agent. A critical, unexpired alert (e.g. an open incident with a deadline) is
  silently removed, and the only trace is `unobservableCriticalAlerts` in the
  `PromptWindow` metadata, which is not shown to the model (`providers/prompt.ts:537-553`,
  `929-931`). An expired alert has no staleness marker in `AlertObservation`
  (`engine/observe.ts:1692-1717`), so the agent cannot tell it is stale.
- **F2/F9 (divergence):** `applyAgentObservability`'s `delayed` branch does not filter
  alerts at all (it only strips `CURRENT_DAY_KEYS` arrays), and its `missing` branch drops
  `alerts` because `alerts` is in `MISSING_RECORD_KEYS` (`observability.ts:292-315`). The
  same level therefore has three different alert policies across
  `buildDayPrompt`/`get_observation`/other reads.
- **No alert is a settlement input.** `AlertObservation.settlementInput` exists
  (`engine/observe.ts:1698`) and advisory projections are labelled, but alerts are never
  written into state.

## Fix direction

Make `delayed` age-based on record day (keep records older than today) rather than
expiry-inverted, keep critical unexpired alerts with an explicit "delayed" label, and share
one alert policy between both transforms (see findings F1/F2).

**Runtime not re-probed.**
