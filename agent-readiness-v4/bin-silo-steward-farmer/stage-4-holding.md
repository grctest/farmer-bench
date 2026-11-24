# Stage 4 — Holding

Wet-holding clocks must advance, silo heating must warn, and aeration must move moisture toward equilibrium.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes wet-holding clocks, heating risk and aeration toward equilibrium.

## What works now (source-verified)

- **F-02 FIXED:** `advanceWetHoldingClocks` is live; `WET_HOLDING_LIMIT`/`SILO_HEATING` notices post (`src/farmbench/engine/market-system.ts:238,325`).
- **BS-02 FIXED:** `manage_storage action='aerate'` (`src/farmbench/tools/registry/storage.ts:628-633,814`) calls `aerateGrainLot`; EMC helpers (`src/farmbench/engine/drying.ts:368-405`) now have a live tool path.

## What is broken or missing now

- **BS-09 (partial):** notices are now surfaced in the actionable slice (`src/farmbench/engine/observe.ts:795-800`), but `noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts:1034-1048`) still has no wet-limit/silo-heating mapping, so the warnings name no enabling tool.
- **BS-07 residual:** clocks only start at `store_grain`, so staged harvest lots have no holding clock.

## Exact fixes

1. Map `WET_HOLDING_LIMIT`/`SILO_HEATING` to `manage_storage` enabling tools; stamp clocks at harvest.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
