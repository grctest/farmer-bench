# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime "not re-probed"; all findings below are source-verified.

## F-10-01 (Medium, source-verified) — `delayed` leaves `noticeCount` stale

- File/symbol: `src/farmbench/runner/observability.ts#applyObservability` (delayed branch `:213-240`); count contract `src/farmbench/engine/observe.ts:1984`.
- Why: the `delayed` branch filters `observation.notices` but spreads the original observation, so `noticeCount` still reports the pre-filter count. The `missing` branch does recompute it (`observability.ts:265`). An agent comparing the count with the list sees a phantom backlog, and delta logic (`observationDelta`, `observe.ts:3623-3625`) can report a false change.
- Exact fix: in the delayed branch compute `const notices = observation.notices.filter(...)` and return `{ ...observation, notices, noticeCount: notices.length, ... }`.
- Regression: positive — for a delayed observation with 3 notices, 1 from today, `observation.notices.length === observation.noticeCount === 2`. Negative — a hidden current-day notice must not still be counted.

## F-10-02 (Low, source-verified) — `full` level emits no `observability.reportKey`

- File/symbol: `src/farmbench/runner/observability.ts#applyObservability` (`:190` early return vs `:194`/`:204`/`:233`/`:268`).
- Why: `observabilityReportKey` exists to group results by fidelity without exposing the seed, but `full` returns before the key is computed, so full-fidelity artifacts cannot be grouped or distinguished from "no fidelity metadata".
- Exact fix: compute `reportKey` before the `full` early return and attach `observability: { level, reportKey, notes: [] }` for `full`, or export the key through a side channel that does not alter prompt goldens.
- Regression: positive — `applyObservability(obs, {level:'full', seed:'s'}).observability?.reportKey` equals the hash of `full:s`. Negative — the prompt body must remain byte-identical for `full`.

## F-10-03 (Low, source-verified, documented) — read-tool payloads are fidelity-projected

- File/symbol: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (`:72-80`).
- Why: the strict lens "payloads identical at every fidelity" is not met for read-only tools: their data is projected through `applyAgentObservability`. This is the documented contract (`lat.md/providers.md:43`), not a state leak, but it means a payload diff across levels is expected and must not be treated as canonical divergence.
- Exact fix: none required for correctness; if byte-identical payloads are desired, gate projection behind an explicit option. Otherwise document that only mutation payloads and canonical state are invariant.
- Regression: positive — canonical `FarmRun.state` hash is identical across levels for the same calls. Negative — a read tool's projected payload may differ; it must never write to state.

## F-10-04 (Low, source-verified) — two projection paths disagree on what `missing` hides

- File/symbol: `src/farmbench/runner/observability.ts#applyObservability` (`:242-274`) vs `#applyAgentObservability` (`:292-315`, `:399-407`).
- Why: `get_observation` at `missing` keeps `alerts`/`deadlines`, while generic read tools at `missing` may drop arrays named `alerts`/`deadlines`. The same level therefore hides different information depending on which read path an agent uses.
- Exact fix: share one record-key policy (e.g. pass `MISSING_RECORD_KEYS` minus `alerts`/`deadlines` for the observation path, or add them to the observation transform) and document the chosen policy.
- Regression: positive — for the same underlying data, `get_observation` and a generic read agree on which record categories can vanish at `missing`. Negative — memory entries/sections remain protected.

## F-10-05 (Low, source-verified) — no withheld-critical record in the `get_observation` payload at `delayed`

- File/symbol: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:535-551`) vs `src/farmbench/runner/dispatcher-transcript.ts:91-94`.
- Why: the prompt window lists critical alerts hidden by fidelity with their enabling tools, but the `get_observation` tool result does not, so an agent that reads observation through the tool at `delayed` cannot see that a critical alert was withheld.
- Exact fix: reuse the `unobservableCriticalAlerts` computation in `observationWithSessionContext` and attach it to the projected observation (or its `observability` metadata).
- Regression: positive — a future-expiry critical alert absent at `delayed` appears in the withheld list with `enablingTool`. Negative — the visible alert list is unchanged.
