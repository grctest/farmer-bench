# Variant pricing

## Scope

Do `priceHtaContract` and `contractPricingType` drive locked, spot, spread and floor outcomes?

## Live caller chain

- `priceHtaContract` — `src/farmbench/engine/marketing-contracts.ts:822`; live caller is the `price_hta` tool (`src/farmbench/tools/registry/markets.ts:1106`). It sets `htaPriced = true` and `priceCentsPerUnit = delivery spot` (or an advice-adjusted value) and charges the HTA lock fee.
- `contractPricingType` — `src/farmbench/engine/markets.ts:248`; called by `settleDueForwardContracts` at line 1287.
- `settleDueForwardContracts` — `src/farmbench/engine/marketing-contracts.ts:973`; live caller `src/farmbench/engine/market-system.ts:569` inside `createMarketSystem`, which is part of `createStandardSystems` (`src/farmbench/engine/systems.ts:278`). It runs every phase.
- Effective price branch (`marketing-contracts.ts:1288-1295`):
  - unpriced `hta` → `deliverySpot`
  - `basis` → `deliverySpot + basisCentsPerUnit`
  - `min_price` → `max(contract.priceCentsPerUnit, deliverySpot)`
  - everything else (forward / priced hta / deferred_pay) → `contract.priceCentsPerUnit`

## Probe evidence (`--seed 1`)

| Contract | Variant | Signed | Locked via `price_hta` | Spot at delivery | Settled per bu | Settlement cash |
|---|---|---|---|---|---|---|
| `FWD-0-120-0001` | forward | 517 | — | 455 | 517 | 206,800 |
| `FWD-0-120-0002` | hta | 495 | 474 (day 130) | 459 | 475 | 190,000 |
| `FWD-0-120-0003` | basis (+20) | 495 | — | 447 | 469 | 187,600 |
| `FWD-0-120-0004` | min_price floor 467 | 467 | — | 453 | 470 | 188,000 |
| `FWD-0-120-0007` | deferred_pay | 495 | — | 465 | 408 (after drying/shrink) | 152,226 receivable |

Readings:

- **Locked (forward):** the 450 bps premium is preserved even though spot fell from 495 to 455 (517 vs 455 = +13.6%).
- **Spot (HTA):** `price_hta` locked 474 at day 130; the unpriced delivery spot at day 152 was 459. The lock was really used (`htaPriced: true`, settlement 190,000 not 400×459 = 183,600).
- **Spread (basis):** 447 spot + 20 basis = 467; settlement 469/unit.
- **Floor (min_price):** the 467 floor bound even though spot had fallen to 453 (`effectiveBasePrice = max(467, 453)`).
- `contractPricingType` returned the correct variant for every contract in `get_contract_settlement`.

## Findings

### F-05 (Medium) — a "locked" contract price is still adjusted by buyer standing and grade at settlement

`settleDueForwardContracts` computes `reputationBasePrice = round(effectiveBasePrice × standing.priceMultiplier)` (line 1302) before `qualityAdjustedPriceCents` (grade). In the probe, `price_hta` locked **474** on day 130, but the HTA settled at **475**: the earlier forward delivery had raised the elevator's reputation score by 2, so `reputationPriceMultiplier(52) = 1.002` and `round(474 × 1.002) = 475`. A locked contract therefore does not pay the exact locked number. This is consistent with the buyer-standing design, but the docs' "forward offers lock price" and the settlement readout do not disclose the applied multiplier.

**Fix:** freeze the standing multiplier at signing for the locked variants (compute the payable price once when the contract is written), or add `standingMultiplier` and `standingAdjustedPriceCents` to `ForwardSettlementReceipt` and `get_contract_settlement` so the difference is explicit.

### F-04 (Medium, fees cross-ref)

See [03-fees.md](03-fees.md) for the min-price fee-band mismatch.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **pass** — all four pricing types resolve to distinct, real settlement cash; the "locked" semantics are softer than the doc wording (F-05).
