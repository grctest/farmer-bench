# Stage 4 — Unit leakage guard

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/flowers.md#Markets and settlement`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` routing an oilseed lot under a `sunflower_flowers` bunch alias; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source path fails closed before pricing on unit/grade mismatch; committed proxy delta 13,948c seed 3 (**committed-artifact**) has no forged arm.
- Source symbols inspected: `engine/flower-contract.ts#isFlowerCropId` rejects oilseed `sunflower` (documented in `lat.md/flowers#Catalog identity and units`); `engine/market-sale-paths.ts#bushelOnlyLotBlock`; `tools/registry/market-channels.ts:466-471,497-535`; `engine/direct-channels.ts#channelSaleUnit` (`:42-47`) and `#channelAcceptsGrade` (`:63-73`).

A bunch channel cannot reprice a pounds lot; the missing-unit declaration that previously allowed an ~80× mint is **fixed** (`markets.json:59,84,146`).
