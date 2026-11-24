# Stage 2 — Grain carts

Cart assignment and combine-starvation estimates must constrain harvest throughput.

## Intended behavior

`lat.md/crop-operations#Harvest logistics` describes grain carts preventing combine starvation; `lat.md/scheduler` describes capacity interplay.

## What works now (source-verified)

- `assignGrainCart` (`src/farmbench/engine/harvest-logistics.ts:73-104`) records a cart assignment with a `starvationRisk` estimate (`:85-93`), and starvation alerts surface through `buildObservation` (G-2).

## What is broken or missing now

- **HL-2:** no `cartCapacityBu >= 1` / finite validation (`:73-93`); a zero/negative value is accepted and throws on the next tick via `assertHarvestLogisticsState` (`src/farmbench/engine/state/invariants-extra.ts`).
- **HL-3:** carts are not a farm resource — `cartId` is arbitrary, `cartCapacityBu` caller-supplied; `starvationRisk` never reaches scheduler/yield (source-verified).
- **HL-8:** IDs `CART-${orderId}` (`:90`) duplicate on repeat assignments.
- **HL-12:** any work order is accepted, not just harvest.

## Exact fixes

1. Validate `cartCapacityBu` before persisting (HL-2).
2. Add a real cart fleet and apply a starvation throughput/yield penalty (HL-3).
3. Use unique ids and gate on harvest orders (HL-8/HL-12).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
