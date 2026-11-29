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
