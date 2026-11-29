# Stage 3 — Delays

Purpose: check delays and rescheduling settle. **Verdict: partial**

## Design intent

`lat.md/marketing-channels.md#Forward contracts and collections`:29.

## Source verification

- `livestock.ts:647-664` reschedules and cuts the receivable `[source-verified]`.

## What works

A missed pickup is rescheduled with a reduced amount.

## What is broken or missing for an AI agent

No agent-facing pre-emptive reschedule action.

## How to fix

See F2.

## Evidence

All `[source-verified]`.
