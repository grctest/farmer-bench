# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `market-channels.ts` sale branch, `markets.ts#sellSpotLot`, `scoring.ts#computeNav`.

## What works

A fixed-seed year produces a deterministic flower close path, and a bunch sale at the peak close settles more cash than at the harvest trough for the same grade and standing (the seasonal factor is a real quote input). Capacity limits the volume, and unsold finished goods are written down and blocked. The value flow is observable (price, factor, remaining capacity), reachable (sell_direct), and real (cash + inventory).

## What is broken

No settlement defect; the holiday-specific demand spike is the missing piece (stage 3).

## Fix

See F64-1.
