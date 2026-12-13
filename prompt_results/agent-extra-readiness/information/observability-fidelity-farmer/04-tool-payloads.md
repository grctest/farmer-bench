# Stage 4 — Tool payloads

Do tool results and payloads carry the same values at every fidelity level?

## Mutation payloads: yes

`runner/dispatcher.ts#invokeToolInternal` (lines 969-980) computes `result` from
`invokeToolCore`, then calls `observationWithSessionContext(session, name, result.data, …)`.
That helper returns `data` unchanged unless `findTool(name)` is a read-only tool
(`runner/dispatcher-transcript.ts:69-70`). `isReadOnlyTool` returns false for an explicit
`readOnly: false` before the `get_` prefix rule (`tools/registry-types.ts:128-131`), and
`get_advice` is the only registry entry with `readOnly: false`
(`tools/registry/info-advice.ts:243`). Therefore every mutating result (including cash
charges, work-order activation, `end_phase`) is identical at every fidelity level.

## Read payloads: projected, but inconsistently

`applyAgentObservability` (`runner/observability.ts:342`) projects read-only results:

- `noisy` scales numbers whose object key is in `NOISY_NUMERIC_KEYS` (soilWaterMm,
  soilTemperatureC, gddAccrued, healthPct, feedReserveKg, waterReserveL) and, only when the
  caller passes `noisyScalars`, every finite numeric leaf. The dispatcher does not pass
  `noisyScalars` (`runner/dispatcher-transcript.ts:72-80`), so most numbers are exact.
- `delayed` strips arrays under keys `notices`, `postings`, `events`, `transcript`,
  `activity` whose entries carry `day === currentDay` (`observability.ts:283-289`,
  `withoutCurrentDay`, `isCurrentDayRecord`). Records without a `day` field are kept.
- `missing` drops entries from any array whose leaf key is in `MISSING_RECORD_KEYS`
  (fields, herds, workOrders, notices, inventory, lots, alerts, deadlines, …)
  (`observability.ts:292-315`), and appends a root `observability` note. It does **not**
  correct sibling totals; the note says so explicitly ("sibling totals remain as originally
  reported", `observability.ts:455-461`).
- `memory`-domain reads protect `entries`, `sections`, `scratchpad` from `missing`
  (`dispatcher-transcript.ts:77-79`).

`get_observation` is handled separately through `applyObservability`, so at one level the
two entry points can disagree: e.g. at `missing` the main observation keeps `alerts` while
`applyAgentObservability` drops `alerts` from other read payloads; at `delayed` the main
observation filters alerts by expiry while the generic projection leaves alerts untouched
and instead strips current-day arrays. See F2.

## Defects

- **F5:** `get_advice` is a paid read (`readOnly: false`), so its entire payload is exempt
  from projection; at `noisy`/`delayed`/`missing` it returns exact truth. That is a fidelity
  bypass for the one read an agent explicitly pays for.
- **F8:** `toolViewFor` recomputes `readOnly` as `tool.readOnly === true || name.startsWith('get_')`
  (`tools/registry.ts:1019`), ignoring the explicit false, so the shared `ToolView` reports
  `get_advice` as read-only even though the dispatcher does not. The only in-repo consumer is
  a length assertion (`tests/unit/zz-todo-v3-contracts.test.ts:155`), so this is a latent
  inconsistency, not a live projection bug.
- No fidelity-derived value reaches a mutation payload, alert or settled field: the
  projection happens after the handler and its output is only returned to the agent.

**Runtime not re-probed.**
