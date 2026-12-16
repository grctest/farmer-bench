# Stage 4 — Baling gate

Question: does the bale action refuse wet hay, respect storage capacity, mint provenance and an ordinary `hay` lot, and cap combustion loss?

## What works

- **source-verified** the bale path refuses hay above the catalog severe-moisture gate (`WET_BALING_SEVERE_MOISTURE_PCT`, `elevator_severe_moisture_pct ?? 22`) and a warm-holding silo-heating risk (`haySiloHeatingRisk` / `siloHeatingRisk(moisturePct, 25, holdingHours)`); a wet bale is a sale-block, not just a warning.
- **source-verified** baling requires the windrow to be `ready`, mints an ordinary `hay` inventory lot with provenance (field, cut, quality) and stamps `combustionRiskPct` on the lot.
- **source-verified** the Night combustion draw is bounded by a published maximum share per night (`FORAGE_COMBUSTION_MAX_LOSS_SHARE`, line 146) and consumes the risk, so a wet bale cannot destroy unbounded value.

## Gaps

- The bale tool accepts a `qualityPct`/moisture label? The engine derives the lot quality from the windrow record; if any caller label survives it would be a forged-moisture seam. The windrow record is engine-owned, which is good, but the bale handler is in the tool layer and needs its own check.
- Storage capacity is enforced at intake via `storageCapacityAvailable`, but the forge storage check may be per-kind only.

## Fix

- Confirm the bale handler ignores caller moisture/quality (echo in `ignoredArgs`), and mint the lot through `harvestToInventory` so the ordinary lot gates apply.
