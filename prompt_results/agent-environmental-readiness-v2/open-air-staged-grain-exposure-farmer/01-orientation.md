# Stage 1 — Orientation

Question: does the harvest readout expose staged-lot cover, moisture and hours before the Night pass?

## What works

- **source-verified** `get_storage_status` and the storage observation slice publish each lot's moisture, wet-holding hours, storage structure and quality; a lot with no structure or a unit mismatch is visibly unstored.
- **source-verified** `grainNightShrinkLoss` distinguishes `stagedOutdoor` from bin paths, and the market Night pass (market-system) emits storage-loss and heating notices that name the affected lot.
- **source-verified** `manage_storage` actions (bin prep, bait, transfer) are exposed, so the agent can move a lot into a bin.

## Gaps

- The readout does not say "this lot is staged outdoors and will lose X bu tonight"; the agent must infer `stagedOutdoor` from a missing/mismatched structure.
- There is no cover or tarp field on the lot to read (see [02](02-exposure.md)).

## Fix

- `src/farmbench/tools/registry/storage.ts#storageToolEntries`: add `stagedOutdoor`, `exposureLossBuTonight` and `wetBinHours` per lot.
