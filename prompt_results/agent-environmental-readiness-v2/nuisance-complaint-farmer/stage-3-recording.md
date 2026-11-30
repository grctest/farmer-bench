# Stage 3 — Recording

Question: do events create real complaints?

## Design intent

`lat.md/community-welfare.md` and `lat.md/environmental-systems.md` define complaint events and standing records.

## What works (source-verified)

- `applyCommunityComplaintEvents` (`community.ts:1100-1150`) maps catalog events and causal signals to `recordNeighbourComplaint`, which mutates standing through `adjustNeighbourStanding` with bounded deltas, emits deduplicated `COMMUNITY_COMPLAINT` notices, and is wired from the Night finance/lifecycle pass. Nothing here is notice-only.

## What is broken / missing for an AI agent

- The 7-day causal dedup (`:1141`) collapses repeated nuisances into one standing hit per week, undercounting a persistent offender (finding 3).

## How to fix

Derive the dedup window per complaint kind from the catalog event band.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: recordNeighbourComplaint (:549) and applyCommunityComplaintEvents (:1196) are live; 7-day dedup (Low) remains open.
