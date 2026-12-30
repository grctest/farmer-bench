# 02 — Notice production

## Scope

Find the systems that emit notices and how `uniqueNoticeId` marks each event.

## What works

- Notices are `NoticeState` records (`src/farmbench/engine/state/record-state.ts:33`): `id`, `day`, `yearIndex`, `phase`, `code`, `message`, optional `enablingTool`. **There is no severity field.**
- Emission is spread across the engine and tool registry: `uniqueNoticeId(` appears in 58 source files (168 occurrences), e.g. `src/farmbench/tools/registry/inputs.ts:458` (`NOTICE-INPUT-ETA-<year>-<day>`), `src/farmbench/tools/registry/finance-credit.ts:1058` (`NOTICE-PLEDGE-…`), `src/farmbench/engine/water-rights.ts:1748`, `src/farmbench/engine/workforce.ts:382`.
- `uniqueNoticeId(base, notices)` (`src/farmbench/core/ids.ts:335`) delegates to `uniqueId` (`src/farmbench/core/ids.ts:271`): it returns `base` when unused and appends `-2`, `-3`, … when the base is already taken, so several notices emitted in one tick from the same base cannot share an id. This is the contract described in `lat.md/core-primitives.md#Identifiers`.
- `stableNoticeId(eventKey)` (`src/farmbench/core/ids.ts:322`) returns the event key verbatim for callers that dedupe by id.
- Enabling tools are derived at observation time by `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:5927`): an explicit `notice.enablingTool` wins, otherwise the code is mapped through `NOTICE_TOOL_BY_CODE` (line 5566) and validated against the live registry (`validateRegisteredToolReference`). An unmapped code yields no enabling tool.
- A synthetic comparator notice (`MACHINE_COLD_EXPOSURE_COMPARATOR`) is generated per machine per observation in `src/farmbench/engine/observe-views.ts:7714` with a deterministic id `machine:cold-exposure-comparator:<year>:<day>:<machineId>` (`src/farmbench/engine/machinery.ts#machineColdExposureComparator`) and merged into the feed; it is not persisted in `state.notices`.

## Evidence

- `source-verified` — the emission map and `uniqueNoticeId` semantics above.
- `runtime-probed` — a seed-1 run that only calls `end_phase` accumulates real notices: 17 by day 2, 53 by day 11, 81 actionable by day 23 (103 total). No notice was a no-op: every one is a persisted `NoticeState`.
- `injected-state-probe` — `noticeEnablingTool` mapping works through the observation: in the 130-notice burst every `CROP_NOT_MATURE`-style code resolved to an enabling tool (`actionableNotices: 130`), while an intentionally unmapped code stayed passive in the 60/60 probe.

## Gaps for an AI agent

- No severity/priority field exists on produced notices, so the observation has no way to order which notice matters most once the 100-cap binds (see [06-enabling-tool-loss.md](06-enabling-tool-loss.md)).
- `state.notices` is append-only across a year: no retention window was found in engine pruning, so late-year observations merge ~1,500 historical notices before slicing.
