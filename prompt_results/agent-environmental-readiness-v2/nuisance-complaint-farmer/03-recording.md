# Stage 3 — Recording

Question: do events create real complaints?

## What works

- **source-verified** `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight` calls `applyCommunityComplaintEvents(state, clock)` at the head of the Night finance chain (lifecycle-night.ts:15-27; finance-system.ts:159).
- **source-verified** the catalog-event path requires an active window (inclusive start, exclusive expiry), maps an event id to a kind, dedupes on `NOTICE-COMPLAINT-<event.id>`, records `{kind,magnitude,source:'event',recordKey:noticeId}` and appends a `COMMUNITY_COMPLAINT` notice naming neighbour and magnitude (community.ts:1654-1697).
- **source-verified** `recordNeighbourComplaint` persists a `ComplaintRecord` on the neighbour, docks standing, increments `complaints`, and mirrors the applied delta into the reputation graph (community.ts:788-852).
- **source-verified** nighttime causal signals (spills/manure violations, erosion/runoff, night field work, escaped animals, spray violations) file odour/runoff/noise/trespass/drift complaints (1259-1314, 1698-1732); wildlife crop damage and security alarms record their own sources (1334-1422, 1530-1631).
- **source-verified** spray drift records through the same path with real exposure geometry (crop-interventions.ts:344-434). Records are capped at 64 per neighbour (`MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR`, community.ts:603, 846-849), and `respond_to_complaint` consumes a record so a notice cannot pay twice (tools/registry/community.ts:1863-1869; community.ts:671-695).

## Gaps

- Records are an undeclared cast on `NeighbourState` with no invariant (NF-3).
- `livestock-husbandry.ts:1709-1713` (overdue disposal) and `bees.ts:1952-1981` (bee stings) call the recorder with no detail: full `-12`, no record, no notice (NF-7).
- The spray record key is derived from the retained record count, so it can collide after the 64-record cap or after a response and silently drop a complaint (NF-8).
- Repeat suppression is a `clock.day`-based 7-day window that ignores the year (NF-12) and is applied only to causal/wildlife/security notices, not to catalog events.
- The causal signal set reads lifetime history, so a contained spill or an old violation keeps filing complaints every 7 days (NF-5).
- `respond_to_complaint` accepts record-less notices and restores standing that was never lost (NF-2).

## Fix

- Give every recorder a `ComplaintDetail` and a stable `recordKey`, and emit a notice.
- Key spray records on the work-order/notice id.
- Compare absolute run days for the dedup window.
- Filter causal signals to open/unresolved state.
- Require a persisted record for `respond_to_complaint`.
