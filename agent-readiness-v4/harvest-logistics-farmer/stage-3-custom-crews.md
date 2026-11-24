# Stage 3 — Custom crews

Crew bookings must be priced, non-overlapping and cancellable with a penalty.

## Intended behavior

`lat.md/machinery-labor#Contractor capacity` describes priced windows, non-overlap and cancellation penalties.

## What works now (source-verified)

- `bookCustomCrew` (`src/farmbench/engine/harvest-logistics.ts:104-165`) enforces non-overlap (`SLOT_FULL`, `:127-131`), cash funding (`INSUFFICIENT_FUNDS`) and posts a balanced `contractor_expense`/cash ledger entry (`:138-151`). **G-3 working.**
- The separate `hire_contractor`/`cancel_contractor_booking` path (`src/farmbench/tools/registry/machinery.ts`) charges the documented 25% penalty. **G-3 working.**

## What is broken or missing now

- **HL-1:** no `startDay <= 365` bound (`:110-122`); an out-of-range day is accepted and crashes the next tick.
- **HL-5:** flat `CUSTOM_CREW_COST_CENTS_PER_DAY` (`:13`); no pool, quoted rate, reputation or harvest work order.
- **HL-9:** no `cancel` action in `harvestLogisticsToolEntries`; `cancellationPenaltyCents` never applied to these crews.
- **HL-8:** `CREW-${clock.yearIndex}-${crewId}` ids duplicate (`:154`).
- **HL-12:** `days` is floored for cost/record but used raw for overlap (`:129` vs `:134,155`).

## Exact fixes

1. Bound `startDay` (HL-1); normalize `days` once (HL-12).
2. Quote/book through the contractor market and create a harvest work order (HL-5).
3. Add a `cancel` action posting the computed penalty and use unique ids (HL-8/HL-9).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
