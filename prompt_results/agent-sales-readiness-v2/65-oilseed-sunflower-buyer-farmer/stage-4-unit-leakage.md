# Stage 4 — Unit leakage guard

Intent: the oilseed lot must not be sellable through a `sunflower_flowers` bunch channel, and vice versa (`lat.md/flowers#Markets and settlement`, `lat.md/marketing-channels#Unit-aware crop sale routing`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` with attempted `sunflower_flowers` bunch sale of an oilseed lot, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO` before dispatch); no double-pay result is claimed. Source-verified below.

**Source symbols inspected:** `bushelOnlyLotBlock`/`NON_BUSHEL_LOT_CODE` (`engine/market-sale-paths.ts:43-89`), `marketPriceForLot` (`engine/markets.ts:548-563`), `channelSaleUnit` (`engine/direct-channels.ts:42-47`), unit gate (`tools/registry/market-channels.ts:466-535`), `isFlowerLot`/`isFlowerCropId` (`engine/flower-contract.ts:67-82`).

- Ornamental bunches are refused at bushel-only outlets with `NON_BUSHEL_LOT` (`market-sale-paths.ts:43-76`) and at non-flower direct channels with `UNIT_MISMATCH` (`market-channels.ts:516-535`). A named lot in the wrong unit is rejected before price, grade or capacity (`market-channels.ts:497-515`).
- `isFlowerCropId('sunflower')` is false and `isFlowerCropId('sunflower_flowers')` is true (`flower-contract.ts:67-69`), so an oilseed lot cannot name the florist channel without `NO_SUCH_LOT`/`UNIT_MISMATCH`.
- **Residual leak:** `direct_local`, `direct_csa` and `food_hub` list sunflower but declare no `capacity_unit` or `unit_by_crop`, so `unitDeclared` is false and `expectedUnit` is `undefined` (`market-channels.ts:467-471`). For those channels the oilseed conversion at `:898-903` does not fire (`expectedUnit !== 'lb'`), and `basePrice` becomes the raw 2,000c/**bu** quote applied to a pounds quantity counted under a `bu` capacity key. This is a second, larger mint exposure (F-02, High).

**Verdict:** `works` for ornamentals-vs-oil isolation; `mint defect` for generic sunflower channels (F-02).

**Findings:** F-01, F-02.
