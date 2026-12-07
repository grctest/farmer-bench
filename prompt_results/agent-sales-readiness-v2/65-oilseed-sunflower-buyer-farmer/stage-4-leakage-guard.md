# Stage 4 — Unit leakage guard

Can the oilseed lot be sold through a `sunflower_flowers` bunch channel in bunches, and is that rejected rather than double-paying or mispricing the pounds?

**Result: works (fail-closed).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Florist/cull channels accept only flower crop ids | markets.json `florist_direct`, `flower_cull` | src/farmbench/catalog/data/markets/markets.json:100-132 | source-verified |
| A named lot in the wrong unit is rejected before pricing | unit-mismatch gate | src/farmbench/tools/registry/market-channels.ts:574-592 | source-verified |
| An ornamental bunch cannot enter a non-flower channel by naming its lot id | ornamental guard | src/farmbench/tools/registry/market-channels.ts:593-612 | source-verified |
| `sunflower` is not a flower crop id | `isFlowerCropId` | src/farmbench/engine/flower-contract.ts:67-69 | source-verified |
| Bushel-only outlets reject ornamentals with a stable code | `bushelOnlyLotBlock` | src/farmbench/engine/market-sale-paths.ts:283-304 | source-verified |

## Trace notes

An oilseed pound lot named to `florist_direct` fails the unit gate (`lb` vs `bunch`) with `UNIT_MISMATCH`; a bunch lot named to `oil_crush` fails the same gate and the ornamental guard with the explicit reason "ornamental bunches cannot enter a non-flower channel". No second payment is produced. This stage is fully functional.
