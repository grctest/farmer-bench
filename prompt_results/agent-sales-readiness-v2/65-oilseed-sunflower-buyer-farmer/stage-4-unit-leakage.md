# Stage 4 - Unit leakage guard

Can the oilseed lot be sold through a `sunflower_flowers` bunch channel in bunches, and is
that rejected rather than double-paying or mispricing the pounds?

- Probe command (intended): `bun run farmbench smoke --seed 1`,
  `sell_direct {channel: "florist_direct", crop: "sunflower_flowers", lotId: <sunflower lb lot>}`
  and the reverse (a bunch lot into `oil_crush`).
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts:596-660` (unit resolution, lot match,
  unit mismatch), :650-662 (ornamental into non-flower channel).
- `src/farmbench/engine/markets.ts#marketCrop` :780-784 (no flower-to-oilseed alias),
  `#marketPriceForLot` :662-669.
- `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` :283-304,
  `#bushelOnlyCropBlock` :307-316.
- `src/farmbench/tools/registry/markets-specialty.ts:1086-1125` (flower programme gate).

## Verdict: works

- `marketCrop` does not alias `sunflower_flowers` to `sunflower`, so the two products keep separate quotes and lots.
- A pounds lot named into a florist channel is rejected with `UNIT_MISMATCH` (expected
  `bunch`, actual `lb`) before any price, grade or capacity is applied
  (`market-channels.ts:627-648`).
- A bunch lot named under an oilseed-style crop is rejected both by the unit check and by
  the ornamental-into-non-flower guard (`market-channels.ts:649-662`).
- `marketPriceForLot` fails closed (0) when the lot unit differs from the quote unit
  (`markets.ts:662-669`); bushel-only outlets refuse ornamental lots
  (`market-sale-paths.ts:283-316`).
- In the specialty path, a flower lot must use the florist programme and a florist
  programme lot must match its bunch unit (`markets-specialty.ts:1086-1125`).

No defect found in this stage.

Findings: none.
