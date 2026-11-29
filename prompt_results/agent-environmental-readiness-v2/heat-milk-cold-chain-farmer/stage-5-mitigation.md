# Stage 5 — Mitigation

Purpose: check cooling actions mutate state rather than only warn. **Verdict: partial**

## Design intent

`lat.md/tool-domains.md#Registry groups`:9.

## Source verification

- `animal-care.ts:1756-1785` `cool_tank`; `:1787-1828` `service_cooler` `[source-verified]`.
- `livestock.ts:370` `isEventActive(...'cooler_failure')` re-derives each tick `[source-verified]`.

## What works

Both actions spend cash and mutate tank/cooler state.

## What is broken or missing for an AI agent

Neither expires the event; service has no partial tier.

## How to fix

See F1 and F3.

## Evidence

All `[source-verified]`.
