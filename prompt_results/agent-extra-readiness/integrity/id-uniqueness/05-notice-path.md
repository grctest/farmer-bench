# Stage 5 — Notice path

Question: confirm each notice still mints a fresh id through `uniqueNoticeId` after the pivot.

## What works

- `src/farmbench/core/ids.ts#uniqueNoticeId` delegates to `uniqueId(base, notices)`, suffixing `-2`, `-3`, … against the current notice list; `stableNoticeId(eventKey)` returns the event key verbatim for re-emission dedupe (source-verified, lines 315–340).
- `recordNightNotice` in value-added processing and the market-rhythm notice writer update by stable id instead of appending twins, and the hub's notice-dedup module can assert stable re-emission under `FARMBENCH_VALIDATE_SUMMARY`.

## What is broken or missing

- `uniqueNoticeId` dedups only against the current notices: when retention drops an old notice, its base becomes free again. Because most bases embed year/day/event keys, cross-time reuse is unlikely but not structurally prevented (F2).
- The same-tick collision is a separate, already-fixed issue and is not revisited here.

## Evidence

- Source-verified: `ids.ts` lines 315–340; `invariants-notice-dedup.ts`.
