# Stage 7 - Dedup

## Contract

`lat.md/core-primitives.md#Identifiers`: distinct events must not collide into
one id, and one event must not fan out into misleading duplicates.
`state/invariants-notice-dedup.ts` documents the stable-id convention.

## What works (source-verified)

- `core/ids.ts#uniqueId:134-143` guarantees no id collision against the current
  list by suffixing `-2`, `-3`, ...; `#stableNoticeId:185-190` returns the event
  key for re-emissions.
- `assertUnique(state.notices.map(n => n.id), 'notice')`
  (`engine/state/invariants.ts:1299-1302`) rejects duplicate ids in persisted
  state on every validated tick.
- `assertNoticeStableIdReemission`
  (`invariants-notice-dedup.ts:59-79`) checks that a re-emitted key resolves to
  the same id and that no suffixed twin of it exists.
- The prompt-level alert path de-duplicates alerts by id
  (`providers/prompt.ts#selectPromptAlerts:277-293`), keeping the highest
  severity occurrence.

## What is broken or missing

- **No dedup after the synthetic merge:** `allNotices` concatenates persisted
  notices with cold-exposure comparator notices without an id set
  (`observe-views.ts:4526-4541`). The persisted-list invariant cannot see the
  synthetic entries, so a collision survives into the view and `noticeCount`.
- **The stable-id invariant is nearly vacuous in production:** the only caller
  passes a generic `SUMMARY-<year>-<day>-<phase>` key and runs only when
  `FARMBENCH_VALIDATE_SUMMARY` is set (`engine/tick.ts:111`). It does not check
  each emitted notice event. `noticeDedupReport` has no production caller.
  `stableNoticeId` has no production caller either: every engine emitter uses
  `uniqueNoticeId` (163 call sites), so re-emitting a base that is still in the
  unpruned list allocates a `-2` twin by construction rather than resolving the
  stable id. The suffix makes the ids distinct, but the twin is only
  distinguishable by its numeric suffix.
- There is no notice dedup at the prompt level (unlike alerts), so duplicate
  ids in the merged list would both render.

## Evidence

| Claim | Source |
| --- | --- |
| Suffix allocator / stable key | `core/ids.ts:134-143,185-203` |
| Persisted uniqueness invariant | `state/invariants.ts:1299-1302` |
| No post-merge dedup | `observe-views.ts:4526-4541` |
| Weak production invariant | `tick.ts:111`; `invariants-notice-dedup.ts:59-79` |
| Alert dedup exists, notice dedup not | `providers/prompt.ts:277-293` |

Runtime duplication in a seeded year: **not re-probed**.
