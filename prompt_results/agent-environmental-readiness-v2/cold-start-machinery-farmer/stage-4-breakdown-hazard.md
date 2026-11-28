# Stage 4 — Breakdown hazard

Question: does cold-start risk convert into actual breakdowns?

## Design intent

`lat.md/machinery-labor.md` defines breakdown hazard as a real downtime/parts event.

## What works (source-verified)

- `machinery.ts#breakdownHazard` (`:266-275`) is a bounded probability from condition and hours.
- `machinery-system.ts:384-407` adds `coldRisk` to the breakdown probability, rolls it, applies downtime and stores `coldStartRiskPct` on the result; repair restores condition (`machinery.ts:360-369`) with `COLD_START_REFUSED` registered.

## What is broken / missing for an AI agent

- The uplift applies only to fuel-tank machines (F-03); an agent running non-fuel implements in the freeze sees no breakdown consequence for them in this path.

## How to fix

Extend cold-risk eligibility as in F-03 and publish the realized breakdown cause code in machinery status.
