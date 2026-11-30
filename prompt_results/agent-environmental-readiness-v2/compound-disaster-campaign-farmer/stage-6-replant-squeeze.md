# Stage 6 — Replant squeeze

**Verdict: Time-bounded incident exists; its decisive action does nothing.**

## Design intent

The final squeeze should leave a real, time-bounded replant decision with yield consequences.

## What works

- [source-verified] `INCIDENT_PLAYBOOKS.replant_squeeze` (`emergency-response.ts:126-143`) has `deadlineDays: 3`, `lossPerDayCents: 10_000`, and three priced actions; `advanceIncidentsNight` posts unmitigated losses daily.

## What is broken or missing for the agent

- [source-verified] `replant_field` is a paid no-op (M2) and `replant_squeeze` steps do not auto-open an incident (M3), so an agent can pay for the replant action and still see no stand change or yield recovery.
- [source-verified] Stage severity for the squeeze is collapsed to a magnitude band midpoint (M5), hiding how tight the window is.

## How to fix

- Wire `replant_field` to a real stand/work-order mutation with a yield penalty for a missed deadline, and publish the raw severity/band in the incident read.

## Renewal (current source)

Stage is functional: `INCIDENT_PLAYBOOKS.replant_squeeze` (`emergency-response.ts:126-143`) publishes a 3-day deadline and 10,000c/day loss, and `replant_field` now resets a failed stand with `REPLANT_YIELD_FACTOR` while consuming the seed lot. The decisive action is no longer a no-op (M2 resolved).
