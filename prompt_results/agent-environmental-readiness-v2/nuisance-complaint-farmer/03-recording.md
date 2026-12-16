# Stage 3 — Recording

Question: do events create real complaints?

## What works

- **source-verified** `applyCommunityComplaintEvents(state, clock)` iterates active events (inclusive start, exclusive expiry), maps to a kind, dedupes by `NOTICE-COMPLAINT-<event.id>`, calls `recordNeighbourComplaint` with `{kind, magnitude, source: 'event', recordKey: noticeId}` and appends a `COMMUNITY_COMPLAINT` notice naming the neighbour and magnitude.
- **source-verified** `recordNeighbourComplaint` (`community.ts:788`) mutates the neighbour's standing and complaint count; `recordComplaint` is an alias.
- **source-verified** spray drift, livestock incidents, apiary fallout and manure/water violations call the same recorder, so one authority handles all sources.

## Gaps

- **committed-artifact** the prompt note: repeat nuisances collapse under a fixed 7-day dedup (the `recordKey` window), so a neighbour can be annoyed daily but only the first complaint in the window docks standing.
- For non-drift kinds the target is `neighbours[0]`, not the neighbour nearest the source (see [05](05-proximity.md)).

## Fix

- Make the dedup window per-kind and configurable (or scale the standing delta by count within the window) instead of dropping repeats.
