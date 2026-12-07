# Stage 5 — Notice path

Confirm each notice still mints a fresh id through `uniqueNoticeId` after the
pivot.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Collision suffixes | Yes | `ids.ts#uniqueId` `134-143`; `#uniqueNoticeId` `198-203` |
| Stable event-key id | Yes | `#stableNoticeId` `185-190` |
| Re-emission check | Yes | `assertNoticeStableIdReemission` (`invariants-notice-dedup.ts:63-86`), called under the summary tier (`tick.ts:111-114`) |
| Live callers | Many | e.g. `waste-system.ts:539`, `automation.ts:139`, `water-rights.ts:1619` |
| Dedup covers recycled ids across pivot | Only against the passed list | `uniqueId` builds `new Set(taken.map(e => e.id))` |

## Per-stage trace

- **Tool/schema:** any tool that emits a notice.
- **Registration/availability:** always.
- **Handler:** `id: uniqueNoticeId(base, state.notices)`.
- **Engine mutation:** notice appended.
- **Scheduler/Night caller:** Night notices.
- **Persisted state/invariants:** notices unique in `assertUniqueIds`
  (`invariants.ts:1290-1293`).
- **Observation/alert:** notices are the alert surface.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/core/ids.ts#uniqueNoticeId`.
- **Evidence class:** source-verified.

## What works

The same-tick duplicate-notice collision is fixed: a colliding base becomes
`base-2`, and re-emission of an event key is pinned to the stable id.

## What is broken or missing

`uniqueNoticeId` is a generic `uniqueId(base, taken)`; its name implies notice
scoping but callers pass non-notice lists (F-ID-02), so dedup is only as broad as
the list the caller passes.

## How to fix

See F-ID-02.
