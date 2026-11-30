# Stage 2 — Taxonomy

Question: are odour, runoff, noise and trespass all represented, not only spray drift?

## Design intent

`lat.md/environmental-systems.md` and `lat.md/community-welfare.md` define the complaint taxonomy and nuisance sources.

## What works (source-verified)

- `community.ts#COMMUNITY_COMPLAINT_KINDS:109` publishes the full six-kind taxonomy (including odour, runoff, noise and trespass, not only drift). `tools/registry/community.ts:1388-1393` validates the caller's `kind` against that constant and returns `VALIDATION_ERROR` with `validKinds` otherwise.

## What is broken / missing for an AI agent

- The taxonomy is live at the tool boundary, but `applyCommunityComplaintEvents` only resolves spatial targeting for `drift`/`runoff` (stage 5), so three of the four non-drift kinds are economically weaker.

## How to fix

Keep taxonomy validation; extend proximity resolution to all kinds.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: all six COMMUNITY_COMPLAINT_KINDS (:116) are live, not drift-only.
