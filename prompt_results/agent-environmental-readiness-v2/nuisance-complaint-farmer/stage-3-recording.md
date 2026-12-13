# Stage 3 - Recording: do events create real complaints?

## What works (source-verified)

- `applyCommunityComplaintEvents` runs in the Night lifecycle pass
  (`src/farmbench/engine/finance/lifecycle-night.ts`). For each active catalog complaint event it
  records one complaint (notice id `NOTICE-COMPLAINT-<event>` deduped), with the kind from
  `complaintKindForEvent` and the magnitude from `eventMagnitude`
  (`src/farmbench/engine/community.ts#applyCommunityComplaintEvents`).
- `recordNeighbourComplaint` docks the target neighbour's standing through
  `adjustNeighbourStanding`, mirrors the applied delta into the reputation graph and increments
  the complaint count (`src/farmbench/engine/community.ts#recordNeighbourComplaint`).
- Night causal signals record real complaints from persisted nuisance state with the same path,
  and wildlife/security night paths add their own complaints.
- `respond_to_complaint` consumes the complaint notice, charges a priced mitigation
  (`max(100, |standingDelta(kind)| * 100)` cents to repairs) and restores bounded standing, then
  replaces the notice with `COMPLAINT_RESPONDED`
  (`src/farmbench/tools/registry/community.ts`).

## What is broken or missing

- **Event complaints mostly target the wrong neighbour.** For odour, noise, trespass and
  crop damage the target is `(next.neighbours ?? [])[0]`, not the nearest or most exposed
  neighbour, even though `complaintTargetForKind` exists and is used for causal signals. A noise
  complaint can dock a distant farm instead of the town.
- **Fixed 7-day dedup.** A causal complaint of a kind suppresses all further complaints of that
  kind for seven days (`notice.day > clock.day - 7`), regardless of magnitude or new evidence, so
  persistent nuisances are undercounted.
- The response cost is derived from the kind's default standing delta, not the actual complaint's
  magnitude, so a mild and a severe complaint cost the same to answer.

## How to fix

1. Use `complaintTargetForKind` for every recorded complaint (event and causal).
2. Replace the fixed dedup with a per-source cooldown or a cap on complaints per neighbour per
   week, and keep magnitude in the notice.
3. Price the response from the notice's recorded magnitude.
