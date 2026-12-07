# Verification — ornamental sunflower

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for year-boundary); `realism_v1` where zone/weather/pollination matters.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/sunflower_flowers.json`.
- Read `engine/crop-completion.ts` (1368–1587), `engine/flower-quality.ts` (120–255), `engine/flower-enterprise.ts` (210–379), `engine/flower-contract.ts` (40–164).
- Single-term greps for `cut_flowers|sunflower_flowers` in `water-rights.ts`, `bees.ts`, `crop-quality.ts`, `yield.ts`, `labor.ts`, `flower-contract.ts`.

## Verified
- Cut window gate, cooler gate, bunch minting, cut counter, regrowth reset, final-cut history.
- Vase-life decay and grade cascade; persisted sale grade; cull exclusion.
- Demand cap and per-day settlement de-dup.
- Sclerotinia host membership distinct from oilseed sunflower; distinct bee key; provisional frost hardiness.

## Could not verify
- Full dispatcher success (no probe).
- Hive cost-boundedness end-to-end (OS-03).
- `flowerCutCycleForYear` rollover branch (not re-read).

## Note on tooling
The `grep` tool returned inconsistent results for long alternation patterns; verification used single-term greps and direct reads.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.
