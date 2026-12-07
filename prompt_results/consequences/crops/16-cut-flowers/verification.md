# Verification — cut flowers

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for year-boundary); `realism_v1` where zone/weather matters.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/cut_flowers.json`.
- Read `engine/crop-completion.ts` (1368–1587).
- Read `engine/crop-completion-harvest.ts` (390–429).
- Read `engine/flower-quality.ts` (120–255).
- Read `engine/flower-enterprise.ts` (210–379).
- Read `engine/flower-contract.ts` (40–164).
- Single-term greps: `applyFlowerHarvestCompletion`, `flowerCut`, `FLOWER_STEMS_PER_BUNCH`, `cut_flowers` in `water-rights.ts`.

## Verified
- Cut window gate, cooler gate, bunch minting, cut counter, regrowth reset, final-cut history.
- Vase-life decay, grade cascade, persisted sale grade, cull exclusion.
- Demand cap, per-day settlement de-dup, `QUALITY_REFUSED` → `sell_direct`.
- Sclerotinia host membership; provisional frost hardiness.

## Could not verify
- Full dispatcher success (no probe).
- `flowerCutCycleForYear` rollover branch (not re-read).
- Cooler-full contention path in detail.

## Note on tooling
The `grep` tool returned inconsistent results for long alternation patterns; verification relied on single-term greps and direct file reads.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.
