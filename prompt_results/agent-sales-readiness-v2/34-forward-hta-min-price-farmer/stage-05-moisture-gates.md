# Stage 5 - Moisture gates

**Question:** does a moisture-failing delivery get rejected or repriced at the gate?

**Answer:** it is skipped and excused from shortfall - neither rejected with a code nor repriced. The contract can end `settled` with zero revenue and no notice.

## What works (source-verified)

- Severe elevator moisture: a lot above the catalog severe gate is skipped without being excused (`src/farmbench/engine/marketing-contracts.ts:1188-1195`), so it becomes a shortfall and books the buyback (the documented safety-reject behaviour).
- Contract moisture spec: a lot wetter than `maxMoisturePct` is skipped and counted in `moistureRejectedQuantity` (`:1196-1206`), which is excused from the shortfall calculation (`:1299-1307`). The checked-in test `tests/unit/sales-tails-contracts.test.ts:52-86` asserts status `settled`, zero shortfall, no default and `receipt.moistureRejectedBu = 100`.
- Conforming wet grain is shrunk and dried through `elevatorScaleShrink`/`elevatorDryingFeeCents`, with the drying fee posted to `storage` (`:1207-1255`; `src/farmbench/engine/markets.ts` `sellSpotLot`).
- The receipt records `moistureRejectedBu`, `shrinkBu`, `dryingFeeCents` and fee bands (`marketing-contracts.ts:93-131`, `:1474-1484`).

## What is broken or missing for an agent

### P34-03 - Moisture rejection is unbounded and can zero `deliveredQuantity`

`moistureRejectedQuantity += lot.quantity` counts the **whole lot** for every wet lot, even when only a small part of the contract remains (`marketing-contracts.ts:1199-1206`). The excuse is `min(contract.quantity, moistureRejectedQuantity)` (`:1299-1302`), so a single wet 1,000-bu lot excuses a 10-bu contract entirely. If a later dry lot still delivers 10 bu, `remainingQuantity = max(0, 10 - 10 - 10) = 0` and the code then overwrites `deliveredQuantity = contract.quantity - excusedQuantity = 0` (`:1303-1310`) even though 10 bu were delivered and paid. The receipt shows `grossBu > 0` and `deliveredBu = 0`.

**Why it matters:** the contract record misreports what was delivered, which feeds `get_contract_settlement`, shortfall bookkeeping and any downstream read of `deliveredQuantity` (roll/cancel use it to size the remaining quantity, `advanced-systems.ts:1350-1353`, `:1676-1679`).

**Fix:** bound the rejected quantity to the remaining contract quantity at that point (`min(remaining, lot.quantity)`) and compute `deliveredQuantity` from actual paid deliveries, not by overwriting it.

### Observability gap

A moisture rejection produces no notice and no enabling tool (the settlement is an automatic engine pass, not a tool result). The agent learns only from `get_contract_settlement` after the contract has closed. There is no path to dry the grain and redeliver the same contract.

**Fix:** emit a `CONTRACT_MOISTURE_REJECTED` notice with the rejected bushels, the gate and `manage_storage` as the enabling tool; or keep the contract open for a redelivery instead of settling it.

## Evidence

- Source symbols: `settleDueForwardContracts`, `elevatorScaleShrink`, `elevatorDryingFeeCents`, `forwardSettlementReceipt`.
- Live-caller chain: `market-system.ts:551` -> `settleDueForwardContracts` (`marketing-contracts.ts:831`) -> moisture gate (`:1188-1206`) -> shortfall/excuse (`:1299-1310`) -> receipt (`:1474-1484`).
- Checked-in test read as evidence (not run): `tests/unit/sales-tails-contracts.test.ts`.
- No dispatcher probe was run.
