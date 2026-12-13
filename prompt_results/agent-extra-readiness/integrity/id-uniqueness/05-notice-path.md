# Stage 5 - Notice path

Does each notice still mint a fresh id through `uniqueNoticeId` after the pivot?

## What works

- `uniqueNoticeId(base, notices)` delegates to `uniqueId` (`ids.ts:136-145,198-204`) and checks against the **entire current notice list**, not just this tick's notices. There are 222 call sites across `engine/`, `tools/` and `runner/` (e.g. `automation.ts:142`, `animal-enterprises.ts:1157`, `bees.ts:1050`).
- Notices accumulate in `state.notices` and are not pruned in the paths audited (no `MAX_NOTICES` cap or removal slice found), so a base that collided once keeps its suffixed twin and a later emission gets a further suffix instead of reusing an id.
- `stableNoticeId(eventKey)` (`ids.ts:186-196`) returns the event key verbatim for the validity boundary, and `assertNoticeStableIdReemission` (`invariants-notice-dedup.ts:63-86`) pins the convention that re-emission resolves to the same id, never a `-2` twin.
- The full hub checks raw notice-id uniqueness (`invariants.ts:1298-1301`).

## What is missing

- `I-05` (Low): `assertNoticeStableIdReemission` is called only from `tick.ts:111`, inside the `FARMBENCH_VALIDATE_SUMMARY=1` block (`tick.ts:17-18,109-115`). By default only raw id uniqueness is checked, not the stable-event-key convention.
- The prompt's distinction holds: the dedup covers **same-list collisions** (including a base reused later while its twin still exists), but it has no persisted high-water mark - if a notice is ever removed (e.g. a future archive/prune), its id can be recycled. It does not protect against a recycled notice id after removal.

## Verdict

Functional: the pivot cannot recycle a notice id while notices are retained; the stable-id check is opt-in.
