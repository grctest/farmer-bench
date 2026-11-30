# Stage 6 — Response

Purpose: check warning-driven actions mutate state. **Verdict: working**

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry`:37.

## Source verification

- `livestock-tick.ts:207-268` applies shelter/cold mitigation `[source-verified]`.

## What works

Responses change the next-tick loss, not just notices.

## What is broken or missing for an AI agent

The warning itself does not point to the action (F1).

## How to fix

See F1.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Warning-driven shelter/water actions mutate herd state before damage. Governing symbols re-verified in `src/`: `thiConceptionPenalty`, `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`. Leading caveat: [Medium] danger booleans carry no enabling tool and delivery remains observation-only.
