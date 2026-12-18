# Stage 5 — Notice path after the pivot

## The two documented notice helpers

`src/farmbench/core/ids.ts`:

- `#stableNoticeId(eventKey)` (lines 322–327) returns the event key verbatim; the docstring says a notice id is "derived only from its event key, never from the current notice list, tick order or a suffix counter".
- `#uniqueNoticeId(base, notices)` (lines 335–340) delegates to `#uniqueId` (lines 271–280): if the base is taken, it appends `-2`, then `-3`, against **the current notice list only**.

`uniqueNoticeId` has many live callers, e.g. `engine/bees.ts` line 1380 (`hiveHazardBaseId`), `engine/water-rights.ts` line 1748, `tools/registry/workforce.ts` lines 313/660/727/819, `engine/automation.ts` lines 180/302/412/431/527/647. That half is real and reachable.

`stableNoticeId` has **no emitter caller**. Grep over `src/farmbench` finds only two references: its own definition and `engine/state/invariants-notice-dedup.ts` line 59 inside `assertNoticeStableIdReemission`. Every notice emitter either uses `uniqueNoticeId` or writes a literal id.

## The tick check is flag-gated and synthetic

`src/farmbench/engine/tick.ts` lines 110–115:

```ts
if (FARMBENCH_VALIDATE_SUMMARY) {
  assertNoticeStableIdReemission(
    `SUMMARY-${current.clock.yearIndex}-${current.clock.day}-${current.clock.phase}`,
    current.notices,
  );
}
```

- `FARMBENCH_VALIDATE_SUMMARY` is read once from the environment (lines 18–19) and is off by default.
- The event key is a synthetic `SUMMARY-…` string that no emitter ever uses, so `uniqueNoticeId` returns it unchanged and the check can only fail if a notice literally has that id. It does not audit any real notice.
- `noticeDedupReport` (`invariants-notice-dedup.ts` lines 18–47) has no other caller.

So the documented "notice identity is checked on the tick" is true only under an opt-in flag and does not examine real notices.

## The dedup heuristic cannot tell a suffix from a base

`noticeDedupReport` derives an event key with `id.replace(/-\d+$/, '')` (line 24). Two consequences:

1. **False positives.** A legitimate numeric base such as `NOTICE-COMPLIANCE-AUDIT-0` and `NOTICE-COMPLIANCE-AUDIT-1` are grouped as twins of `NOTICE-COMPLIANCE-AUDIT-`.
2. **Namespace overlap.** `uniqueId` suffixes with `-<n>`, so `base = "NOTICE-A"` twice yields `NOTICE-A-2`. A different event whose base is literally `NOTICE-A-2` is indistinguishable from that suffixed twin. `stableNoticeId('NOTICE-A-2')` would also return `NOTICE-A-2`.

## After a sell/re-buy pivot

A notice base usually embeds an entity id (`NOTICE-SPILL-${spill.id}`, `NOTICE-PICKUP-${item.id}-…`, `NOTICE-LIMIT-FILLED-${item.id}`). If the entity id is re-minted (stage 4):

- the new generation reuses the exact base, so `uniqueNoticeId` returns `base-2` while the old notice `base` still describes the previous generation;
- the suffix therefore records "second notice with this base", not "second generation of this entity";
- if the old notice was dropped by a bounded market-notice cap (`appendBoundedMarketNotices` refuses rather than drops, so today this is only the complaint-response removal), the suffix can be reused.

There is no generation token in the notice base, so a reader cannot distinguish the two entities.

## Notice removals

`respond_to_complaint` (`tools/registry/community.ts` lines 1863–1884) filters the answered complaint notice out and appends `NOTICE-COMPLAINT-RESPONDED-<id>`; the list length is unchanged. `appendBoundedMarketNotices` (`engine/market-rhythm.ts` lines 108–133) refuses notices past the daily cap instead of dropping old ones. As far as this audit found, `state.notices` length is non-decreasing, which is the only reason `src/farmbench/engine/effects.ts` line 171 (`` id: `NOTICE-${String(state.notices.length + 1).padStart(6,'0')}` ``) does not currently collide.

## Notice-path verdict

`uniqueNoticeId` works as a same-list suffixer; it is not a cross-pivot identity. The stable-id convention that would fix that is published but unused by emitters, and the only tick check is an opt-in synthetic one.
