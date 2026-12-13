# Stage 6 - Unsold perishability

Does an unsold flower lot actually spoil or write down after the holiday, or does
`SHELF_LIFE_SPOILAGE_SHARE` / the graded-lot expiry gate never fire?

- Probe command (intended): `bun run farmbench smoke --seed 1`, hold a harvested bunch lot
  uncooled for 20 days and a processed bouquet past its shelf life, then diff inventory
  quantity, value and the ledger against the holiday sale run.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` :1218-1320 - flower
  branch :1228-1320 (vase-life decay, grade downgrade, quantity and value write-down);
  caller `src/farmbench/engine/agronomy.ts:2150`.
- `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` :153-209.
- `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` :295,
  `#gradedLotSaleGate` :444-475, `#advanceProcessingNight` :1029-1110; caller
  `src/farmbench/engine/labor-system.ts:546`.
- `src/farmbench/engine/crop-completion-harvest.ts:1480` - `storedYearIndex` stamped at
  harvest, which starts the decay clock.
- `src/farmbench/tools/registry/market-channels.ts:760-776` - cooler gate on the sale.

## Verdict: works

- Raw bunch lots: the Night agronomy pass decays vase life from the persisted snapshot,
  downgrades the grade monotonically and writes down **quantity** (bunch lots only) and
  `valueCents` by the same factor. A passed holiday really costs inventory and NAV.
- Processed flower goods: `advanceProcessingNight` marks expired batches spoiled, cuts
  the lot value by 60% (`SHELF_LIFE_SPOILAGE_SHARE`) and posts a cash-neutral
  inventory/loss write-down, so the ledger and NAV agree.
- `gradedLotSaleGate` refuses a spoiled graded lot with `EXPIRED_PRODUCT` at the sale
  outlet, so the written-down lot cannot be sold as fresh.
- The flower cooler gate (`flowerCoolingGate`) makes an uncooled/failed-cooler sale fail
  with an enabling tool instead of silently paying premium.

No defect found in this stage.

Findings: none.
