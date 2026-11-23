# Stage 3 — Fees

The persona expects `FORWARD_PREMIUM_BPS` and `MIN_PRICE_FEE_BPS` to be charged rather than displayed. The premium is real but only for `forward`-family pricing, and the min-price fee is really debited at signing — through *different* constants, leaving `MIN_PRICE_FEE_BPS` dead. Separately, the calibrated roll and cancellation fees are bypassed by caller-controlled tool defaults of `0`.

## What works

- `FORWARD_PREMIUM_BPS = 450` (`src/farmbench/engine/marketing-contracts.ts:38`) is applied in `forwardOfferPriceCents` (`:153-166`, `price = spot * 10450/10000` at `:159-161`). That helper is called by `signForwardContract` for `forward` and for a default `min_price` floor (`:308-315`) and by `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1351`), so the 4.5% premium reaches the stored contract price and, for a `forward` contract, settlement cash (`marketing-contracts.ts:683`).
- The min-price fee is charged at signing: `signForwardContract` debits `marketing` and credits `cash` for `quantity * (minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu())`, with `INSUFFICIENT_FUNDS` if cash is short (`marketing-contracts.ts:336-370`). Those helpers read `CONTRACT_FEE_BANDS.minimumPricePremium` (15–30¢/bu midpoint 22.5) and `minimumPriceService.centsPerBu = 4` (`src/farmbench/engine/calibrated-finance.ts:37-45,80-90`), so a real ~26.5¢/bu leaves cash. [[lat.md/marketing-channels#Forward contracts and collections]]
- `contractRollOutcome` and `contractCancelOutcome` do post real ledger entries when a fee is supplied: `roll_forward_contract` debits `marketing`/credits `cash` for the fee (`src/farmbench/tools/registry/advanced-systems.ts:920-948`) and `cancel_forward_contract` debits `cash` or credits it for the net gain/loss (`:1052-1093`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- **`MIN_PRICE_FEE_BPS` is dead.** It is defined at `marketing-contracts.ts:43` (`150`); a caller trace across `src/` and `tests/` finds **no** other reference — not even a public re-export. `[[lat.md/marketing-channels#Forward contracts and collections]]` names it as pricing minimum-price terms, but the live fee comes from `calibrated-finance.ts`. An agent reading the docs cannot predict the charged fee.
- **Calibrated roll/cancel fees are bypassed.** `roll_forward_contract` passes `numberArg(input, 'feeCentsPerUnit', 0)` (`advanced-systems.ts:904`) and `cancel_forward_contract` passes `numberArg(input, 'cancelFeeCents', 0)` (`:1036`). Because `contractRollOutcome`'s `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`marketing-contracts.ts:4`, band midpoint 4¢/bu at `calibrated-finance.ts:56-60`) and `contractCancelOutcome`'s `htaShortfallCancellationFeeCentsPerBu()` default (`marketing-contracts.ts:1037-1039`, band 10–15¢/bu at `calibrated-finance.ts:63-69`) only apply when the argument is *undefined*, the tools always send a number and therefore charge **zero** unless the caller volunteers a fee. An agent can roll and cancel fee-free; a confused agent can also set an arbitrary fee. This is a caller-controlled cost, not an engine-set one. [[lat.md/validity#Calibration and performance]]
- **Fee bands are not observable.** `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) has no read tool, so none of these costs can be anticipated from `get_market_offers` (`registry/observe.ts:1321-1356`).

## How to fix

- Either route `MIN_PRICE_FEE_BPS` through the signing fee calculation (e.g. clamp the calibrated premium into the bps band) or delete it and correct [[lat.md/marketing-channels#Forward contracts and collections]] so the documented constant is the one actually charged.
- Stop passing `0`: in `roll_forward_contract` and `cancel_forward_contract` omit the optional fee argument when the caller supplies nothing, so the engine's calibrated defaults apply; treat any caller fee as an override only if an operator-approved policy allows it.
- Publish `CONTRACT_FEE_BANDS` and the resolved fee per variant through `get_market_offers` or a dedicated `get_contract_fee_schedule` tool.

## Evidence

Source-verified: `marketing-contracts.ts:4,38,43,153-166,308-315,336-370,973-1005,1020-1056`; `calibrated-finance.ts:37-45,56-90`; `registry/observe.ts:1351`; `advanced-systems.ts:904,907,920-948,1036,1039,1052-1093`; caller trace for `MIN_PRICE_FEE_BPS` found only its definition and public re-exports. [[lat.md/validity-evidence#Baselines]]. No fixed-seed fee probe exists; see folder README.
