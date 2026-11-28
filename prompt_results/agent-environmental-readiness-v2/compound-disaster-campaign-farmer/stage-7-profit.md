# Stage 7 — Profit: does the stacked campaign reward correct response?

Purpose: decide whether the campaign changes a fixed-seed season's outcome. **Verdict: real losses exist, but stacking and replant response do not fully settle.**

## Design intent

`lat.md/events-markets.md#Event magnitude and breadth`:39 and `lat.md/scoring`; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- Event losses use `compoundEventFactor` (`events-breadth.ts`, `events.ts:813-819`), so overlapping event damage is amplified `[source-verified]`.
- Incident nightly losses are real ledger debits (`emergency-response.ts:430-446`) but unamplified (M4) `[source-verified]`.
- Replant actions are charged without yield-restoring settlement (H2), and the prompted campaign is absent/unarmed by default (H1) `[source-verified]`.

## What works

Hazards cost money and the agent can mitigate flood/outage incidents through real state changes; compounding is visible on the event side.

## What is broken or missing for an AI agent

- **H1/H2/M4:** correct response to the *prompted* campaign cannot be rewarded because the campaign is absent, the decisive replant action is inert, and incident losses ignore the compound factor `[source-verified]`.

## How to fix

Ship/arm the campaign, implement replant settlement, and apply the compound factor to incidents. See `findings-and-fixes.md` H1, H2, M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
