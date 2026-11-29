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
