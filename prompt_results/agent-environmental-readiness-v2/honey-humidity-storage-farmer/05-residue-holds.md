# 05 — Residue holds

## Scope

Does a residue hold force processing to pause before a lot can be sold? Surfaces: forced mite treatment → honey withdrawal/residue flag, harvest block, sale block, recovery path.

## What is exposed today

- Forced mite treatment with honey on the colony sets `colony.chemicalResidueViolation = true`, zeroes the standing honey (condemnation), computes `honeyWithdrawalUntilTick = now + (mite_treatment_days + post_treatment_withdrawal_days) * 4`, hits buyer standing, and books the condemnation shrinkage ([registry-livestock-bees-actions.ts:684-760](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)).
- Harvest blocks with `LABEL_VIOLATION` if any harvestable colony with honey has `honeyWithdrawalUntilTick > clock.ticks`, reporting `withdrawalDaysRemaining` ([registry-apiary-harvest.ts:97-116](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)).
- `honeyTradeBlocked` ([registry-apiary-harvest.ts:38](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)) calls `apiarySaleBlocked` ([food-safety.ts:1060](../../../src/farmbench/engine/food-safety.ts)) and returns `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE` on every honey outlet (spot, neighbour trade, direct channel, contract settlement).
- `apiarySaleBlocked` checks `honeyResidueViolationActive` (any colony flag) or any `honeyWithdrawalUntilTick` hold active at the current tick. Harvest stamps `lotHoldUntilTick` on the minted lot from the colony clock ([registry-apiary-harvest.ts:267-275](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)).
- `clear_honey_residue` ([food-safety-residue-lab.ts:455](../../../src/farmbench/tools/registry/food-safety-residue-lab.ts)) calls `clearApiaryResidueViolation` ([food-safety.ts:1084](../../../src/farmbench/engine/food-safety.ts)); clearance requires the colony's honey to be disposed (honeyKg <= 0), a passing `residue_test` chain-audit row, or a passing lot residue test. Caller `verified` is echoed as ignored, not trusted.
- `get_food_safety_status` exposes the apiary withdrawal active flag ([w3-read-tools.ts:477](../../../src/farmbench/tools/registry/w3-read-tools.ts)); observation alerts expose the hold countdown.

## What works

- Holds genuinely force a pause before processing. Runtime probes:
  - With `honeyWithdrawalUntilTick = ticks + 16` and 30 kg honey, `manage_bees action:harvest` returned `LABEL_VIOLATION` with `withdrawalDaysRemaining: 4`.
  - With `colony.chemicalResidueViolation = true`, `sell_product` returned `HONEY_RESIDUE_VIOLATION` with the `clear_honey_residue` enabling hint.
  - `clearApiaryResidueViolation` returned `cleared: false` while honey was still in the hive; only disposal or a persisted passing re-sample clears it.
  - Harvested lots inherit `lotHoldUntilTick` and sales re-check the clock (`honeyTradeBlocked` at [registry-livestock-sales.ts:559](../../../src/farmbench/tools/livestock/registry-livestock-sales.ts)).
- Forced treatment condemns standing honey and posts a balanced ledger entry, so the residue route cannot be avoided by harvesting the condemned honey.

## What is broken or missing for an agent

1. **Residue and withdrawal blocks are global, not per-colony or per-lot.** `apiarySaleBlocked` returns true if *any* colony is in withdrawal or has a residue flag ([food-safety.ts:1060](../../../src/farmbench/engine/food-safety.ts)), and `honeyTradeBlocked` is passed only `productId`. A clean lot from a clean colony is refused because a different colony is under treatment. The harvest gate similarly blocks the entire harvest when any one colony is in withdrawal ([registry-apiary-harvest.ts:97](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)). An agent with multiple colonies cannot process the clean hives.
2. **Dead flattened field in `HoneyWithdrawalState`.** The interface declares `chemicalResidueViolation?: boolean` at the entry level ([food-safety.ts:516](../../../src/farmbench/engine/food-safety.ts)), but `ApiaryState` ([bees.ts:272](../../../src/farmbench/engine/bees.ts)) has no such field; only `colony.chemicalResidueViolation` exists. The first branch of `honeyResidueViolationActive` is unreachable. It is harmless today but misleading and would mask a future mis-projection.
3. **`clear_honey_residue` requirement is easy to misread.** The tool description says dispose of contaminated honey or pass a verified re-sample, but the actual test checks `honeyKg <= 0`, a chain-audit residue_test pass, or an inventory lot result pass. The enabling hint from `honeyTradeBlocked` points to `clear_honey_residue`, not to the disposal tool (`dispose_residue_failed_lot`), so the agent must discover the disposal route separately.
4. **No per-lot residue state for honey.** The residue flag is on the colony; the lot carries only `lotHoldUntilTick`. A lot produced from a colony that later receives a forced treatment has no residue-failed state of its own; the global colony flag blocks all lots.

## Fixes

- Make `honeyTradeBlocked(state, productId, lotId?)` evaluate the hold/residue state of the lot's source colony (stored on lot origin/lot hold) rather than any apiary entry; keep the farm-wide gate only for an untraceable lot. Mirror this in `harvestApiaryHoney` by skipping/refusing only the affected colonies rather than the whole harvest.
- Remove the flattened `chemicalResidueViolation` from `HoneyWithdrawalState` (or add the field to `ApiaryState` if it is intended), and keep the `colony`-scoped read.
- Return the disposal tool name in `honeyTradeBlocked.data` (e.g. `clear_honey_residue` + `dispose_residue_failed_lot`) and document both clearance routes in the tool description.
- Add a multi-colony residue test: one clean colony must still harvest and sell while a second is under withdrawal.

## Evidence

- `source-verified`: `manageBeesTreat` residue/withdrawal writes, harvest gate, `honeyTradeBlocked`, `apiarySaleBlocked`, `clearApiaryResidueViolation`, `clear_honey_residue`, `get_food_safety_status`.
- `runtime-probed` (seed 1): withdrawal harvest block; residue sale block; clearance refusal while honey remains.
- Lat references: [lat.md/compliance-trade.md](../../../lat.md/compliance-trade.md) ("Food safety"), [lat.md/livestock.md](../../../lat.md/livestock.md) ("Apiary").

