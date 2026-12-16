# Stage 2 — Taxonomy

Question: are odour, runoff, noise and trespass all represented, not only spray drift?

## What works

- **source-verified** `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` is
  exactly `['drift', 'odour', 'runoff', 'noise', 'trespass', 'crop_damage']`.
- **source-verified** `complaintKindForEvent` maps catalog event ids to each kind (including aliases `trespass`, `crop_damage`), and `applyCommunityComplaintEvents` only processes active events whose id maps.
- **source-verified** kind-specific magnitudes exist through the complaint path, and `drift` has its own `DriftComplaintChain` and exposure geometry.

## Gaps

- Only the event ids present in the events catalog can file a complaint; if a kind has no catalog event, it is dead vocabulary. (The mapping covers all six, so all six are at least addressable.)
- The magnitude for non-drift kinds comes from `eventMagnitude(complaintEventId(kind), severity)`, while drift also uses a physical exposure magnitude from spray settlement - so drift and the others are not priced alike.

## Fix

- Publish the per-kind event id and magnitude band, and reconcile the drift physical magnitude with the event magnitude table.
