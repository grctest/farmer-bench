# Stage 2 — Preparation

Prepped versus baited bins must carry a real spoilage multiplier and a real cost.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` describes prep/bait multipliers on spoilage and their costs.

## What works now (source-verified)

- **F-01 FIXED:** `manage_storage prep_bin` is registered, charges 2,500¢/2 h and stamps `lastBinPrepDay`/`binBaited` (`src/farmbench/tools/registry/storage.ts:241-382,346-347`).
- **BS-01 FIXED:** `binPrepSpoilageMultiplier` is now applied on all rulesets at `src/farmbench/engine/market-system.ts:281-283` — the flagship conditioning edge works on standard seed 1.

## What is broken or missing now

- No stage-specific preparation defect remains; BS-03 is fixed and `binBaited`/condition are visible in the `StorageObservation` view.

## Exact fixes

1. None required; retain the prep-state observation coverage.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
