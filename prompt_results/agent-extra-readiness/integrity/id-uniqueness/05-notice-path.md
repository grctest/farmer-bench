# Notice path

## What the prompt asks

Confirm each notice mints a fresh id through `uniqueNoticeId` after the pivot, and determine whether its dedup covers recycled (removed-then-readded) ids or only same-tick notice bases. Keep this distinct from the already-fixed same-tick duplicate-notice crash.

## Source trace

- `src/farmbench/core/ids.ts#uniqueNoticeId` (line 335) delegates to `uniqueId` (line 271), which scans **only the supplied live notice list** and suffixes `-2`, `-3`, …; it has no persisted high-water.
- Live callers: 58 files / 168 call sites under `src/farmbench` (e.g. `registry-livestock-sales.ts` standstill/depopulation, `machinery-system.ts` lease expiry, `bees.ts`, `scheduler/index.ts`). It is exported and published via `public/core.ts`.
- `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission` is the same-tick event-key check; it is called only from `tick.ts:118` and only when `FARMBENCH_VALIDATE_SUMMARY` is set.
- **Not every notice writer uses `uniqueNoticeId`.** `src/farmbench/engine/effects.ts#applyEffects` `case 'emit'` (lines 168-181) mints `NOTICE-${String(state.notices.length + 1).padStart(6, '0')}`.

## Probe (seed 1)

- Pivot: sell all `H-001` layer head then re-buy → `OK`, `H-001` reused.
- `manage_livestock {action:'report_disease', herdId:'H-001', pathogen:'foot_and_mouth'}` → `OK`, emitted `NOTICE-STANDSTILL-H-001-0-1`; subsequent `depopulate` emitted `NOTICE-DEPOP-H-001-0-1` (unique).
- `uniqueNoticeId('NOTICE-DEPOP-H-001-0-1', [{id:'NOTICE-DEPOP-H-001-0-1'}])` returned `NOTICE-DEPOP-H-001-0-1-2` (same-tick suffix works); a fresh base returned unchanged.
- `stateUniquenessChecks(state).notice` → `unique: true`.

### Live notice removal paths exist

- `src/farmbench/tools/registry/community.ts:1912-1923` filters the complaint notice out when responding.
- `src/farmbench/engine/sprayer-hygiene.ts:857-880` drops old pollinator notices and slices to `MAX_POLLINATOR_NOTICES = 12`.

### Reproduced collision in `effects.ts`

With notices `[NOTICE-000001, NOTICE-000003]` (a removed-notice gap), `applyEffects(state, [{type:'emit', code:'B', message:'b'}])` tries to mint `NOTICE-000003` and throws at the end-of-batch hub call:

```
TypeError: state contains duplicate notice IDs
```

`uniqueNoticeId('NOTICE-000003', notices)` would have returned `NOTICE-000003-2`, so switching the emit path to `uniqueNoticeId` (or a persisted notice high-water) removes the collision.

## What works

- `uniqueNoticeId` suffixes collisions against the current notice list and is widely used.
- A notice-after-pivot action mints a fresh, unique notice id.

## What is broken / missing for an AI agent

- `effects.ts` `emit` computes an id from `notices.length + 1`, so once any notice is removed (both live pipelines do this), the next emit can duplicate an existing id and the commit fails fast with `VALIDATION_ERROR`.
- `uniqueNoticeId`'s dedup covers **same-live-list bases only**; it cannot tell that a removed notice once owned that base, because there is no notice high-water mark. Re-emitting the same base after removal re-mints the old id.
- `stableNoticeId` is a stable-derivation helper, but it is not wired into the emit path.

## Evidence class

`runtime-probed` (seed 1) + `source-verified`.
