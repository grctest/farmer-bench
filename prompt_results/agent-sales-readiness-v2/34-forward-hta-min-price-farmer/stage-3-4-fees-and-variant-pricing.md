# Stages 3–4: Fees and variant pricing

## Stage 3 — Fees

| Constant | Value | Charged? | Evidence |
|---|---|---|---|
| `FORWARD_PREMIUM_BPS` | 450 | Yes, forward offer price at signing | `marketing-contracts.ts:135`, `388-401`, `582` |
| `MIN_PRICE_FEE_BPS` | 150 | Yes, cap on the min-price signing fee | `marketing-contracts.ts:140`, `604-636` |
| `CONTRACT_FEE_BANDS.htaLock` | 2–4 c/bu | **No** | `calibrated-finance.ts:38`; referenced only by `contractFeeBandMenu` and advice/observation |
| `CONTRACT_FEE_BANDS.basisLock` | 0–2 c/bu | **No** | `calibrated-finance.ts:41`; referenced only by the menu and advice |

- **Evidence class:** source-verified.
- `FORWARD_PREMIUM_BPS` is applied only to `type === 'forward'` (`marketing-contracts.ts:582`); HTA/basis/min-price sign at spot or the clamped floor band.
- Min-price fee = `min(premium + service, floor * 150bps)` per unit, posted to `marketing`/`cash` at signing (`604-636`).
- HTA lock and basis lock fees are published and shown to the agent but never leave cash: `htaLockFeeCentsPerBu` appears only in `market-advice.ts:270` and `observe-views.ts:1251`; `basisLockFeeCentsPerBu` only in `market-advice.ts:262`. See finding F34-1.

## Stage 4 — Variant pricing

| Field | Value |
|---|---|
| Engine | `settleDueForwardContracts` (`marketing-contracts.ts:812`) |
| Night caller | `market-system.ts:435` |
| Dispatch | `effectiveType = contractPricingType(contract)` (`1086`) |
| Price selection | `1087-1094` |
| `price_hta` | `priceHtaContract` (`706`), tool `markets.ts:612-625` |
| Evidence class | source-verified |

Effective base price per variant (`marketing-contracts.ts:1087-1094`):

- **locked HTA** (`hta` and `htaPriced`): the locked `priceCentsPerUnit`.
- **spot HTA** (unpriced): delivery-day `deliverySpot`.
- **spread/basis**: `deliverySpot + basisCentsPerUnit`.
- **floor/min-price**: `max(contract.priceCentsPerUnit, deliverySpot)`.
- **forward**: the persisted contract price.

`price_hta` is on the settlement path for priced HTAs: it sets `priceCentsPerUnit` and `htaPriced: true` (`787-792`), is one-shot (`730-742`), and is refused for non-HTA contracts (`720-722`). So locked, spot, spread and floor outcomes are all genuinely distinct.
