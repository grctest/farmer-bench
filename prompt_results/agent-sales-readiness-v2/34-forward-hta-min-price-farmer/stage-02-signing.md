# Stage 2 - Signing

**Question:** does `signForwardContract` accept each variant and mutate contract state through the dispatcher?

**Answer:** yes.

## What works (source-verified)

- `sign_marketing_contract` is a registered `markets` tool (`src/farmbench/tools/registry/markets.ts:425`) whose handler validates the crop, the buyer channel, the delivery slot and the type, rejects caller `price`/`priceCents` (`:488-510`), and calls `signForwardContract` (`:582`).
- `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:411-719`) accepts `forward`, `deferred_pay`, `hta`, `basis` and `min_price` (`:434`), validates quantities, delivery day, slot, payment day and capacity (`:420-484`), rejects blacklisted buyers (`:486-498`), and prices from engine state only (`:533-548`).
- It persists one contract on `market.contracts` (`:700-702`) with `pricingVariant` for HTA/basis/min-price and `type: 'forward'` for the stored row (`:660-667`), plus `htaPriced`-style fields resolved later by `contractPricingType` (`src/farmbench/engine/markets.ts:248-252`).
- `deferred_pay` stores `paymentYearIndex`/`paymentDay`/`receivableCents` (`:685-691`); `basis` stores the bounded basis (`:678-680`); `min_price` stores the clamped floor (`:565-591`) and charges its signing fee (`:623-655`); `capacityBu` and `maxMoisturePct` are persisted (`:681-684`).
- Caller floor/basis on the wrong variant is echoed in `ignoredArgs` (`markets.ts:608-625`; `marketing-contracts.ts:589-598`, `:707`).
- The dispatcher validates and invokes the tool normally (`src/farmbench/runner/dispatcher.ts:1283-1303`, `:1458-1476`).

## What is broken or missing for an agent

- **The HTA and basis lock fees are not charged at signing (P34-01).** `signForwardContract` posts a fee only for `min_price` (`marketing-contracts.ts:623-655`); an HTA or basis signing posts nothing.
- **`FORWARD_PREMIUM_BPS` is not applied to `hta`, `basis` or `deferred_pay` (P34-06).** Only `forward` gets the offer price and `min_price` uses it as the band centre (`:564-602`); HTA/basis sign at spot.
- **Caller basis is accepted for basis contracts by design.** It is clamped to the published band and echoed when clamped (`:592-599`); only `price` marks are rejected. The prompt's "caller-supplied price" test passes, but basis is a caller input on this variant.

## How to fix

- Decide whether HTA/basis lock fees are real; if so post them at signing (or at `price_hta`), if not remove them from the menu.
- Document that the forward premium applies to `forward` (and the min-price band), not to the floating variants.
- Keep the basis clamp and its `ignoredArgs` echo.

## Evidence

- Source symbols: `signForwardContract`, `SignForwardContractInput`, `contractPricingType`.
- Live-caller chain: dispatcher (`dispatcher.ts:1476`) -> `sign_marketing_contract` (`markets.ts:425`) -> `signForwardContract` (`marketing-contracts.ts:411`) -> `market.contracts` (`:700-702`).
- No dispatcher probe was run.
