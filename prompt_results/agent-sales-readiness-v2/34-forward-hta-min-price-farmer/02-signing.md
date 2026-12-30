# Signing

## Scope

Does `signForwardContract` accept each variant and mutate contract state through the dispatcher?

## Live caller chain

- Tool: `sign_marketing_contract` — `src/farmbench/tools/registry/markets.ts:862` (in `marketsToolEntries`), phase `M/A/E`.
- Handler: `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (line 451).
- Variant resolution: `src/farmbench/engine/markets.ts#contractPricingType` (line 248) reads `contract.pricingVariant ?? contract.type ?? 'forward'`.
- The tool validates the buyer against the catalog channel (`markets.ts:862-930`), rejects `price` / `priceCents` (`markets.ts:936-937`), then calls `signForwardContract`.

## What the engine accepts

- `type`: `forward`, `deferred_pay`, `hta`, `basis`, `min_price` (engine line 486).
- HTA / basis / min_price are stored as `type: 'forward'` plus `pricingVariant: <variant>` (lines 700-710); `contractPricingType` recovers the variant.
- `deferred_pay` requires `paymentDay`; plain `forward` forbids it.
- `maxMoisturePct`, `capacityBu`, `basisCentsPerUnit`, `floorPriceCentsPerUnit` are optional spec terms.
- `basePriceCentsPerUnit` is a required input, but the engine ignores it for pricing: the price is derived from `marketPrice(market, marketCrop(cropId))`.

## Probe evidence (`--seed 1`)

All seven calls returned `OK` and created records in `state.market.contracts`:

| Call | Contract | type | pricingVariant | Signed price |
|---|---|---|---|---|
| forward 400 bu | `FWD-0-120-0001` | forward | — | 517 |
| hta 400 bu | `FWD-0-120-0002` | forward | hta | 495 |
| basis 400 bu, basis=20 | `FWD-0-120-0003` | forward | basis | 495 |
| min_price 400 bu, floor=467 | `FWD-0-120-0004` | forward | min_price | 467 |
| moisture 400 bu, maxMoisturePct=16 | `FWD-0-120-0005` | forward | — | 517 |
| shortfall 600 bu (soybean) | `FWD-0-120-0006` | forward | — | 1246 |
| deferred_pay 400 bu | `FWD-0-120-0007` | deferred_pay | — | 495 |

Caller-price rejection (runtime-probed):

- `sign_marketing_contract` with `priceCents: 9999` → `VALIDATION_ERROR` ("contract type must be forward, deferred_pay, hta, basis or min_price; prices are engine-set").
- `sign_marketing_contract` with `price: 9999` → `VALIDATION_ERROR` (same).
- The dispatcher additionally echoes any unmodelled price alias (`assertSourceDerivedArgs`, `src/farmbench/runner/dispatcher.ts:159`) into `ignoredArgs` on success, so a caller can never smuggle a price.

## Findings

### F-07 (Medium) — `basePriceCentsPerUnit` is a required input that never prices anything

`signForwardContract` validates `input.basePriceCentsPerUnit > 0` (line 480) but never uses it and never echoes it in `ignoredArgs`; the engine always prices from `marketPrice`. The tool always passes the catalog base price (`markets.ts:1010`), so a provider cannot see or set it, but a direct engine caller gets a required field with no effect.

**Fix:** either remove `basePriceCentsPerUnit` from `SignForwardContractInput` or rename it to `catalogBasePriceCentsPerUnit` and include it in `ignoredArgs` when it differs from the engine quote.

### F-10 (Low) — the engine's `evening` delivery slot is unreachable through the tool

`signForwardContract` defaults `deliverySlot` to `'evening'` and accepts morning/afternoon/evening, but `sign_marketing_contract` rejects anything that is not in the channel's catalog slots (morning/afternoon) and defaults to `channel.delivery_slots[0]`. Not a defect for the current catalog, but it means the engine default can never be produced by an agent.

**Fix:** document the tool-side restriction, or allow `evening` where the channel advertises it.

## Status

- Evidence class: `runtime-probed` (all five variants persisted; caller price rejected).
- Outcome: **pass** for all four variants plus deferred-pay; two minor input-surface issues.
