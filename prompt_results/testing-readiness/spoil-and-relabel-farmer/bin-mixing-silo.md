# Bin mixing and silo heating

Both helpers debit real quantity once through the shared Night shrink path, with integer-safe quantities.

- **S** `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` (`:776`) converts the co-located moisture spread into a spoil share; `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` (`:298–307`) calls it and computes `binMixingSpoilageLoss` once per lot, and `market-system.ts#createMarketSystem` calls `grainNightShrinkLoss` at `:419`, subtracting the loss from `lot.quantity` at `:437`.
- **R** `binMixingSpoilageShare` at spread 0/5/10/20 percentage points → `0 / 0.12 / 0.25 / 0.25`: the share saturates at 25% (finding SR-2, Low: document or extend the cap).
- **S/R** `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` (`:603`) is called in `market-system.ts:411` with warm-grain temperature and lot moisture/age; **R** `siloHeatingRisk(24,25,72)=true`. When true, `siloHeatingLossBu` is subtracted at `:429–437` and a `NOTICE-SILO-HEATING-*` is emitted — a real bushel debit, not an advisory notice.
- **S** `src/farmbench/engine/drying.ts#binMixingSpoilageLoss` and `#binSpoilageLossByUnit` handle bushel/root-weight units with quantization; no fractional quantity was observed in the helper probe.

Verdict: mixing and heating cause one-time, quantity-accurate debits; cap calibration is the only finding.
