# Stage 5 — Hygiene

Purpose: check hygiene actions mutate state and affect penalties. **Verdict: partial**

## Design intent

`lat.md/community-welfare.md#Housing and pasture`:59.

## Source verification

- `predation.ts:554-589` `checkBarnHygiene` `[source-verified]`.
- `livestock-tick.ts:906` `predationIntroductionMultiplier` is the only consumer `[source-verified]`.

## What works

Hygiene is reachable and settled through a paid tool with an enabling tool.

## What is broken or missing for an AI agent

Its effect is limited to disease pressure.

## How to fix

See F3.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Hygiene is a paid mutation but only feeds disease, not lameness or kills (F3). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [High] `dip_footbath` still opts a herd into the full parasite programme and can increase penalties.
