# Stage 7 - Dressing yield under `--seed 1`

## What the loop needs

Different dressing yields must produce different payouts, and the same animal should be valued on one dressing basis across outlets. The prompt asks for a seed-1 comparison; the rerun rules forbid dispatcher probes, so this is a **source-level comparison - not re-probed**.

## Source-level comparison

- Processor delivery (`src/farmbench/tools/registry/markets.ts:1660-1680`): beef/feedlot 0.62, swine 0.74, broiler 0.72, each x live weight lb x catalog price x grade multiplier.
- Live-animal auction book value (`src/farmbench/tools/livestock/registry-livestock-depth.ts:140-184`): `pricePerLb x weightLb x 0.74` for **every** species (line 162), then condition and genetics factors.

For a 500 kg (1,102 lb) beef animal at 210 c/lb graded A: processor basis = 1,102 x 0.62 x 210 = 143,480 c; auction basis = 1,102 x 0.74 x 210 = 171,251 c - a 19% higher dressing basis for the same animal. For swine both are 0.74 and agree. The exact seed-1 bids were not measured.

## What works

Dressing share is applied to real payouts, so yield differences do move money.

## What is broken or missing

**Two dressing authorities (F-21-02).** The auction path hard-codes the pork dressing share for all species. Beef and poultry auction valuations are therefore inconsistent with processor settlement and with their own species.

## Fix

Move the per-species dressing shares into one exported table in `livestock-processing.ts` and use it at both sites.
