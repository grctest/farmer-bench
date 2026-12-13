# Stage 2 - Notice production

## Contract

`lat.md/core-primitives.md#Identifiers`: notice identifiers are formed from an
event key; a re-emitted identical event resolves to one id, and distinct events
must not share an id. `lat.md/tools.md#Observations`: notices reach the agent
through the observation with an enabling tool where one applies.

## What works (source-verified)

- `src/farmbench/core/ids.ts#uniqueId` (lines 134-143) returns the base id when
  free, otherwise the first free `base-2`, `base-3`, ... suffix.
  `#uniqueNoticeId` (198-203) is that allocator against the current notice list.
  `#stableNoticeId` (185-190) returns the event key verbatim.
- `NoticeState` (`engine/state/record-state.ts`, lines 33-43) holds
  `{id, day, yearIndex, phase, code, message, neighbourId?}` - no severity and
  no enabling tool; the enabling tool is derived from `code` when the
  observation is built (`engine/observe-views.ts:4526-4540`).
- Notices are append-only in state:
  `notices: [...state.notices, ...]` (e.g. `engine/agronomy.ts:2209`,
  `engine/automation.ts:139`). No production cap or pruning of
  `state.notices` was found, so the list accumulates for the whole run and the
  observation cap is the only bound.
- There are ~218 notice-append sites and 163 `uniqueNoticeId` calls in
  `src/` (content counts), so id allocation is the common path.
- The observation adds synthetic cold-exposure comparator notices to the
  persisted list before capping (`observe-views.ts:4493-4526`).

## What is broken or missing

- **N-04 (Low):** the merged list is not de-duplicated by id:
  `allNotices = [...state.notices mapped, ...coldExposureNotices]`
  (`observe-views.ts:4526-4541`). If a synthetic comparator id ever equals a
  persisted notice id, both survive and `noticeCount` counts the duplicate.
- **N-03 (Medium):** because `NoticeState` has no severity or critical flag,
  the observation cannot rank notices by importance - only by a code-prefix
  heuristic (Stage 6).
- **Dedup invariant is weak:** `assertNoticeStableIdReemission`
  (`state/invariants-notice-dedup.ts:59-79`) is called with a generic
  `SUMMARY-<year>-<day>-<phase>` key from `engine/tick.ts:111` and only when
  `FARMBENCH_VALIDATE_SUMMARY` is set. It does not check actual notice events,
  and `noticeDedupReport` has no production caller. `stableNoticeId` has no
  production caller either (only the invariant module).

## Evidence

| Claim | Source |
| --- | --- |
| Id allocation | `core/ids.ts:134-143,185-203` |
| No severity/tool on state | `state/record-state.ts:33-43` |
| Append-only | `engine/agronomy.ts:2209`; `engine/automation.ts:139` |
| Synthetic notices merged | `observe-views.ts:4493-4526` |
| Weak dedup invariant | `tick.ts:111`; `invariants-notice-dedup.ts:59-79` |

Runtime emission in a seeded season: **not re-probed**.
