# Stage 2 - Oilseed lot units

Does the harvest path convert biological yield into pounds and bushels via
`oilseedLbPerBushel`, and does the lot retain a pounds-denominated value?

- Probe command (intended): `bun run farmbench smoke --seed 1`, harvest a sunflower stand and read the lot `unit`, `quantity`, `valueCents` and `get_inventory`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel` :2556-2565,
  `#isOilseedWeightLot` :2568-2573.
- `src/farmbench/engine/crop-completion-harvest.ts:455` (bin occupancy bushel
  conversion), :791 (combine loss priced on the lb basis).
- `src/farmbench/engine/crop-zone-commit.ts:386` (zone harvest).
- `src/farmbench/engine/drying.ts:728`; `src/farmbench/tools/registry/storage.ts:2453,
  :2482`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:487`;
  `src/farmbench/tools/registry/market-channels.ts:1162`.
- `src/farmbench/engine/calibrated-finance.ts:179-197` - RMA sunflower profile documents
  the 30 lb/bu basis (25c/lb x 30 = 750c/bu; APH 2200/30).

## Verdict: works

- `oilseedLbPerBushel('sunflower')` resolves the catalog oilseed profile's test-weight
  band midpoint (30), and it has live callers in harvest settlement, zone commit, drying,
  storage capacity, spot sale and direct-channel pricing - not an advisory helper.
- Harvest converts biological yield to bushels for bin occupancy and combines loss on the
  per-pound basis, so the lot is booked in pounds while bushel-denominated infrastructure
  sees a correct bushel equivalent.
- `isOilseedWeightLot` gates the conversion on `unit === 'lb'` plus a known weight basis,
  so a bunch lot never takes it.
- The RMA profile expresses price and APH on the same 30 lb/bu basis, so insurance and
  market math agree.

No defect found in this stage.

Findings: none.
