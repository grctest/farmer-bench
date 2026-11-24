# Stage 4 — Mechanical control

Weed-tool decisions and economics must be priced against another chemical pass.

## Intended behavior

`lat.md/compliance-trade#Application label checks` describes weed-tool economics and the mechanical ladder.

## What works now (source-verified)

- `weedToolDecision` and the activation gate refuse a weeder on large weeds and a hoe on a broadcast crop (v3 probe-confirmed).
- **WF-01 partial:** per-mode resistance now reaches settlement.

## What is broken or missing now

- **WF-05:** `WEED_TOOL_ECONOMICS`/`weedToolEconomics` (`src/farmbench/engine/application-constraints.ts:1216-1238`) still have no settlement caller; the 800¢/ac weeder and 1,400¢/ac hoe are never charged.
- **WF-02:** seedbank saturation makes the ladder effectively unusable on seed 1.

## Exact fixes

1. Charge `weedToolEconomics(tool)` at completion and carry the tool on `order.effectData`; fix seedbank cadence.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
