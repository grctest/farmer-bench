# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime "not re-probed"; all findings below are source-verified.

## F-10-01 (Medium, source-verified) — `delayed` leaves `noticeCount` stale

- File/symbol: `src/farmbench/runner/observability.ts#applyObservability` (delayed branch `:213-240`); count contract `src/farmbench/engine/observe.ts:1984`.
- Why: the `delayed` branch filters `observation.notices` but spreads the original observation, so `noticeCount` still reports the pre-filter count. The `missing` branch does recompute it (`observability.ts:265`). An agent comparing the count with the list sees a phantom backlog, and delta logic (`observationDelta`, `observe.ts:3623-3625`) can report a false change.
- Re-verified: `observability.ts:213-240` spreads `...observation` at `:217` and only replaces `notices` at `:218-220`; the missing branch sets `noticeCount: notices.length` at `:265` (source-verified).
- Improved fix: in the delayed branch compute `const notices = observation.notices.filter(...)` and return `{ ...observation, notices, noticeCount: notices.length, ... }`. Extend the same correction to the sibling derived counts: `noticesDropped` and `actionableNotices` (`observe.ts:2015-2017`) are emitted (`:3257-3258`) and are left stale in both the `delayed` and `missing` branches, and `observationDelta` also diffs `noticesDropped` (`:3626-3634`).
- Regression: positive — for a delayed observation with 3 notices, 1 from today, `observation.notices.length === observation.noticeCount === 2` and `noticesDropped`/`actionableNotices` match the filtered list. Negative — a hidden current-day notice must not still be counted.

## F-10-02 (Low, source-verified) — `full` level emits no `observability.reportKey`

- File/symbol: `src/farmbench/runner/observability.ts#applyObservability` (`:190` early return vs `:194`/`:204`/`:233`/`:268`).
- Why: `observabilityReportKey` exists to group results by fidelity without exposing the seed, but `full` returns before the key is computed, so full-fidelity artifacts cannot be grouped or distinguished from "no fidelity metadata".
- Re-verified: early return at `:190`; `reportKey` computed at `:194` and attached at `:204`, `:233`, `:268` (source-verified).
- Improved fix: export the key through a side channel (e.g. a helper the runner calls when it records the artifact) rather than attaching `observability` to the full observation. Attaching `{ level: 'full', reportKey, notes: [] }` would change every full-fidelity prompt body and any consumer that branches on `observability === undefined`, breaking prompt goldens; if that option is chosen it needs a golden refresh and an explicit opt-in.
- Regression: positive — `applyObservability(obs, {level:'full', seed:'s'})` still returns the identical object, and the runner-side key equals the hash of `full:s`. Negative — the prompt body must remain byte-identical for `full`.

## F-10-03 (Low, source-verified, documented) — read-tool payloads are fidelity-projected

- File/symbol: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (`:72-80`).
- Why: the strict lens "payloads identical at every fidelity" is not met for read-only tools: their data is projected through `applyAgentObservability`. This is the documented contract (`lat.md/providers.md:43`), not a state leak, but it means a payload diff across levels is expected and must not be treated as canonical divergence.
- Re-verified: `dispatcher-transcript.ts:71-80` projects non-`get_observation` reads; the contract is stated in `lat.md/providers.md:43` (source-verified; doc claim committed-artifact).
- Exact fix: none required for correctness; if byte-identical payloads are desired, gate projection behind an explicit option. Otherwise document that only mutation payloads and canonical state are invariant.
- Regression: positive — canonical `FarmRun.state` hash is identical across levels for the same calls. Negative — a read tool's projected payload may differ; it must never write to state.

## F-10-04 (Low, source-verified) — two projection paths disagree on what `missing` hides

- File/symbol: `src/farmbench/runner/observability.ts#applyObservability` (`:242-274`) vs `#applyAgentObservability` (`:292-315`, `:399-407`).
- Why: `get_observation` at `missing` keeps `alerts`/`deadlines`, while generic read tools at `missing` may drop arrays named `alerts`/`deadlines`. The same level therefore hides different information depending on which read path an agent uses.
- Re-verified: `MISSING_RECORD_KEYS` includes `alerts` and `deadlines` (`observability.ts:292-315`), the generic filter applies them (`:397-408`), and `get_observation` uses `applyObservability` (`dispatcher-transcript.ts:91`) whose missing branch touches only fields/herds/workOrders/notices (`observability.ts:242-274`) (source-verified).
- Exact fix: share one record-key policy (e.g. pass `MISSING_RECORD_KEYS` minus `alerts`/`deadlines` for the observation path, or add them to the observation transform) and document the chosen policy.
- Regression: positive — for the same underlying data, `get_observation` and a generic read agree on which record categories can vanish at `missing`. Negative — memory entries/sections remain protected.

## F-10-05 (Low, source-verified) — no withheld-critical record in the `get_observation` payload at `delayed`

- File/symbol: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:535-551`) vs `src/farmbench/runner/dispatcher-transcript.ts:91-94`.
- Why: the prompt window lists critical alerts hidden by fidelity with their enabling tools, but the `get_observation` tool result does not, so an agent that reads observation through the tool at `delayed` cannot see that a critical alert was withheld.
- Re-verified: `unobservableCriticalAlerts` is computed at `prompt.ts:535-551` from `rawObservation` minus visible ids; the `get_observation` path (`dispatcher-transcript.ts:91-94`) only calls `applyObservability` (source-verified).
- Exact fix: reuse the `unobservableCriticalAlerts` computation in `observationWithSessionContext` and attach it to the projected observation (or its `observability` metadata).
- Regression: positive — a future-expiry critical alert absent at `delayed` appears in the withheld list with `enablingTool`. Negative — the visible alert list is unchanged.

## Counts

- Critical: 0
- High: 0
- Medium: 1 (F-10-01)
- Low: 5 (F-10-02 through F-10-05, NEW-01)

## New findings (enhancement pass)

## NEW-01 - Low - `missing` omits records per tick, so `mode:'delta'` reports phantom changes

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/runner/observability.ts:87-94` `observationKey`, `:152-159` `withoutRecord`; `src/farmbench/runner/dispatcher-transcript.ts:95-97` delta baseline; `src/farmbench/engine/observe.ts:3592-3608` `observationDelta`.
- Why: the `missing` omission draw is keyed by `baseKey`, which includes `observation.tick` (`observability.ts:87-94`, used at `:158`). Two `get_observation({mode:'delta'})` calls at different ticks therefore omit different records even when the farm has not changed, and `observationDelta` reports those records as added/removed. At `missing` the delta view is not a state diff but a diff of two independent random omissions, which can send an agent after a field that was merely omitted.
- Exact fix: key the omission draw on run seed, level and record id only (no tick/date), so the omitted set is stable for the life of a record; or compute the delta on the unprojected observations and apply fidelity afterwards.
- Positive regression scenario: at `missing`, two consecutive delta calls with no intervening state change return no `changes` entries for fields/herds/work orders.
- Negative regression scenario: at `full`, the delta output is unchanged, and a real state change still appears in both modes.

## Enhancement pass summary

- F-10-01 - confirmed; scope corrected (sibling derived counts) and fix improved.
- F-10-02 - confirmed; fix needs improvement (attaching metadata to `full` changes prompt goldens).
- F-10-03 - confirmed; fix valid.
- F-10-04 - confirmed; fix valid.
- F-10-05 - confirmed; fix valid.
- NEW-01 - added (Low, source-verified).
- Citation correction in `verification.md`: `play.ts:179` calls `applyAgentObservability`, not `applyObservability`.
- Runtime: not re-probed; no dispatcher probe was authorized.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-10-01 | Medium | OPEN | `runner/observability.ts:213-239` still spreads the observation and filters only `notices`; `noticeCount`, `noticesDropped` and `actionableNotices` stay stale (the `missing` branch sets only `noticeCount` at `:265`). |
| F-10-02 | Low | OPEN | `runner/observability.ts:190` still returns early for `full`, before `reportKey` is computed at `:194`. |
| F-10-03 | Low | BY-DESIGN lat.md/providers.md:43 | The doc states read projection is intentional: `applyAgentObservability` is "applied only to reads by the dispatcher - canonical state is never included or mutated"; projection code at `runner/dispatcher-transcript.ts:71-80`. |
| F-10-04 | Low | OPEN | `MISSING_RECORD_KEYS` still includes `alerts`/`deadlines` (`runner/observability.ts:292-315`) for generic reads, while `get_observation` uses `applyObservability` (`dispatcher-transcript.ts:91`) whose missing branch (`observability.ts:242-274`) leaves them intact. |
| F-10-05 | Low | OPEN | `unobservableCriticalAlerts` is still prompt-only (`providers/prompt.ts:536-553`); the `get_observation` path (`dispatcher-transcript.ts:91-94`) still attaches nothing. |
| NEW-01 | Low | OPEN | `observationKey` still includes `observation.tick` (`runner/observability.ts:87-94`) and feeds the omission draw (`:158,193`), so `missing` omissions vary per tick and `observationDelta` (`engine/observe.ts:3592-3608`) reports phantom changes. |
<!-- closure-pass:end -->
