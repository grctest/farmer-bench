# Stage 5 — Export

Question: does `haulManure` mint an already-settled lot that bulk sale retires without a second credit?

## What works

- **source-verified** `haulManure` validates whole kilograms against the facility level, caps hauls per crop year at `MAX_MANURE_HAULS`, prices freight by load count (`freightCostCents`) and optional sale revenue, requires affordable cost, records a `ManureHaulRecord`, draws the pool and the facility together, and posts the freight (and revenue) through `pay`.
- **source-verified** when `sell` is true the record is `saleSettled`, so the exported lot carries zero book value; `sell_bulk_lot` retires it without crediting cash again (lat.md `environmental-systems#Manure storage and valorization`).
- **source-verified** haul quantities are whole kilograms, so recorded mass, inventory lots and settlement agree.

## Gaps

- The sale price defaults to a provisional constant (`MANURE_PROVISIONAL_CENTS_PER_KG`) rather than a catalog quote; the prompt says the tool layer supplies one shared accessor, but the engine default remains provisional.
- There is no per-facility export capacity or transport lead time; a haul is instantaneous.

## Fix

- Resolve the price through the catalog manure product row and refuse a caller-supplied price at the tool boundary (or echo it as ignored), and add a one-day delivery lag to match `schedule_delivery`.
