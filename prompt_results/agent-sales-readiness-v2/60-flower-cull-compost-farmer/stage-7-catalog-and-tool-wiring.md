# Stage 7 - Catalog and tool wiring

- Status: **works for the sale channel; the cull branch has no live settlement**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/catalog/data/markets/markets.json` (`flower_cull` 117-126), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/manure-storage.ts:307`, `src/farmbench/tools/registry/value-added-processing.ts#dispose_expired_finished_good`.

## What works

- The catalog defines `flower_cull` (cut/sunflower flower crops, afternoon slot, -60% premium, 900 bunches/day, bunch unit, cull-only accepted grade) and `sell_direct` routes it.
- Disposal tools exist: `dispose_expired_finished_good` (graded/processed lots), `dispose_contaminated_eggs`, and the forced-sale disposal inside the direct channel. Compost is exposed through `manage_manure_storage`/`apply_finished_compost`.
- There is no cull-specific product row or compost feedstock record; the nearest owner is the manure/compost path.

## What is broken

Because of stage 3, the cull branch is dead data: the channel is catalogued and routed but cannot settle a cull lot. The -60% premium is also clamped to 0 (finding F59-1 in the 59 audit) if it ever did settle.

## Fix

Fix the outlet block (stage 3), add a flower-cull feedstock record for compost, and preserve the signed cull premium.
