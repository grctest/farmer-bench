# Stage 6 — Public sale

The agent invokes `sell_spot` (or `settle_elevator` / `settle_specialty_contract`) through the dispatcher. The critical question is whether a caller-supplied price can override the engine quote. In current source the answer is no, on every crop sale path.

## What works

- `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:103-143`) inspects `IGNORED_SALE_PRICE_ARGS` and returns `INVALID_SALE` with `CALLER_PRICING_IGNORED` whenever a caller supplies `priceCentsPerBu`/`price`/`unitPriceCents`/etc. The payable price comes from `counterpartySalePriceCents` and the catalog base (`:151-164`).
- The lot's quality-bearing book value is authoritative: `settledLotPriceCents` is called at `:398` with `valueCents`/`valueCentsPerUnit` from the lot and the engine quote as the floor; `settledLotPriceCents` (`market-sale-paths.ts:109-177`) applies the grade discount and reputation terms and rejects stale book values that would otherwise mint money (`:141-165`).
- The same authority is used by `settle_elevator` (`logistics.ts:1064`), `sell_direct`/market channels (`market-channels.ts:573`) and `settle_specialty_contract` (`markets-specialty.ts:1021`).
- Fallback schemas expose `lotId`, `crop`, `quantity`, `scheduleHaul` for `sell_spot` (`input-schema-fallbacks.json`), so a native tool caller can actually address the graded lot. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- `valueCentsPerUnit`, `settledValueFactor` and `qualityIndex` branches in `settledLotPriceCents` are unreachable for standard lots because `InventoryLotState` (`storage-state.ts:27-48`) declares none of those fields; only the `valueCents/quantity` branch is live (F-05).
- A high book value on a discounted grade can still sit above the engine quote (`premiumSignalled`, `market-sale-paths.ts:149-165`); an aged/downgraded lot may be paid its stale book value rather than the current grade band.
- Severe-moisture lots are rejected with `ELEVATOR_REJECTED` and an `enablingTool: 'manage_storage', action: 'dry_batch'` hint (`markets-tool-sell-spot.ts:322-342`), so an agent must perform a separate drying step before the band can be realized.

## How to fix

Either add the missing fields to `InventoryLotState` with writer coverage or delete the dead branches; cap `premiumSignalled` to an explicit quality attribute so a stale book value cannot outrank a current grade.

## Evidence

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:103-164,322-342,398-427`, `market-sale-paths.ts:109-177`, `state/storage-state.ts:27-48`.
- Live callers of `settledLotPriceCents`: `markets-tool-sell-spot.ts:398`, `logistics.ts:1064`, `market-channels.ts:573`, `markets-specialty.ts:1021`.
- No runtime probe (F-09). [[lat.md/events-markets#Markets and prices]]
