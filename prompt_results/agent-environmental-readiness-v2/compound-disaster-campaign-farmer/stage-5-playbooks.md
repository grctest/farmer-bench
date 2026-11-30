# Stage 5 — Playbooks

**Verdict: Reachable and partly real; replant actions are paid no-ops.**

## Design intent

`lat.md/compliance-trade.md#Records and logbooks` / `lat.md/events-markets.md#Events` expect playbooks to produce real response actions (scouting, claims, replanning).

## What works

- [source-verified] Three incident tools are registered in `tools/registry/emergency-response.ts#emergencyResponseToolEntries`; `INCIDENT_PLAYBOOKS` (`emergency-response.ts:29-140`) publishes per-day losses and deadlines.
- [source-verified] `applyPlaybookAssetEffect` (`:171-206`) makes flood `move_machinery`/`sandbag` and outage `check_cold_chain` mutate real machinery/structure state; `respondToIncident` charges and calls it (`:318-409`).

## What is broken or missing for the agent

- [source-verified] `replant_squeeze.actions` include `order_seed` (2,200c) and `replant_field` (3,200c) (`:126-143`), but `applyPlaybookAssetEffect` returns state unchanged for them — the agent pays for no work order, stand reset or seed delivery (M2).

## How to fix

- Convert `order_seed` into a charged seed-lot delivery and `replant_field` into a `create_work_order('plant_field')` / stand reset with a yield-penalty stamp, reusing `crop-completion.ts` authorities.

## Renewal (current source)

Stage is fully functional: `applyPlaybookAssetEffect` (`emergency-response.ts:185-240`) creates a `seed-replant-*` lot with `REPLANT_SEED_UNITS` and resets a failed stand with `REPLANT_YIELD_FACTOR`. Former M2 (paid no-ops) is resolved; flood/outage asset effects were already real.
