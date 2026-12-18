# Stage 2 — Taxonomy

Question: are odour, runoff, noise and trespass all represented, not only spray drift?

## What works

- **source-verified** `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` is exactly `['drift','odour','runoff','noise','trespass','crop_damage']` (community.ts:123-130), and `CommunityComplaintKind` is a closed union (50-56).
- **source-verified** `complaintKindForEvent` maps catalog ids and aliases to all six (1186-1207); `complaintKindForNoticeCode`/`complaintKindForNotice` map notice codes back (701-740); `ComplaintRecordSource` covers `event|causal|wildlife|security|spray|filed` (580-586).
- **source-verified** per-kind magnitude bands exist for all six, including `crop_damage`, in `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` (45-50), and `complaintStandingDelta` multiplies the 12-point base by that band and the clamped magnitude (community.ts:191-198).
- **source-verified** every kind is recordable by an agent through `file_complaint` (tools/registry/community.ts:1613-1683), and wildlife alerts raise a real `crop_damage` complaint path (community.ts:1334-1360; wildlife.ts:625-638, 829-879).

## Gaps

- `crop_damage` has no catalog event: `events.json` holds drift/odour/runoff/noise/trespass rows only, so the `crop_damage`/`neighbour_crop_damage_complaint` branches of `complaintKindForEvent` are unreachable from the event path; only wildlife and `file_complaint` can raise it.
- The dominant dock is the undocumented default `-12` in `recordNeighbourComplaint` when no detail is supplied (community.ts:825-826), roughly twice the 3-9 points the documented taxonomy applies. It bypasses `complaintStandingDelta` and the published band, contradicting the comment at 186-190 that one bounded debit from that function is the only way standing may move.
- `file_complaint` records a complaint but emits no notice, so the taxonomy's `filed` source is invisible to the notice-derived complaint chain.
- No community magnitude is tagged in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`; the bands are provisional by construction but undisclosed as such.

## Fix

- Add a `crop_damage` catalog event (or delete the unreachable mapping and document wildlife as the only event source).
- Route every complaint through `complaintStandingDelta` and publish the per-kind magnitude band on `get_community`.
- Emit a `COMPLAINT_<KIND>` notice from `file_complaint` (or make `complaintChain` read records).
- Register the complaint magnitudes as provisional estimates.
