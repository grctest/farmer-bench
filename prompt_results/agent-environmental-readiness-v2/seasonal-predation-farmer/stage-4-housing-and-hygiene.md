# Stage 4 — Housing and hygiene

Purpose: check guarding actions mutate state. **Verdict: partial**

## Design intent

`lat.md/community-welfare.md#Housing and pasture`:59; `lat.md/environmental-systems.md#Worker safety`:31.

## Source verification

- `predation.ts:554-589` `checkBarnHygiene` `[source-verified]`.
- `predation.ts:364-422` `predationRisk` ignores bedding `[source-verified]`.

## What works

Controls and guardians reduce risk; hygiene is a paid mutation.

## What is broken or missing for an AI agent

Hygiene affects disease, not predation kills.

## How to fix

See F3.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Guarding and hygiene mutate state, but hygiene does not reduce kills (F3). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`. Leading caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
