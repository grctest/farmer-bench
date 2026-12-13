# Stage 3 - Fee bands

**Question:** are `CONTRACT_FEE_BANDS` actually charged to cash rather than quoted only?

**Answer:** the bands that the settlement tools need are charged; the HTA and basis lock bands are not.

## What works (source-verified)

- `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts`) feeds:
  - roll fees through `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (band midpoint) unless a caller fee inside the band is accepted (`marketing-contracts.ts:3-4`, `:1539-1558`), posted at `advanced-systems.ts:1391-1408`;
  - cancellation fees through `htaShortfallCancellationFeeCentsPerBu` (`marketing-contracts.ts:1605-1608`), posted at `advanced-systems.ts:1757-1775`;
  - force-majeure reconciliation through the same cancellation band (`marketing-contracts.ts:111-116`, `:1029-1049`);
  - min-price signing through `minimumPricePremium/ServiceFeeCentsPerBu` capped by `MIN_PRICE_FEE_BPS` (`marketing-contracts.ts:623-655`).
- Out-of-band caller fee overrides are refused and reported (`ignoredFeeOverride`, `marketing-contracts.ts:1543-1557`, `:1611-1624`), so a caller cannot set the fee.

## What is broken or missing for an agent

### R36-06 - HTA lock and basis lock bands are quoted but never charged

`contractFeeBandMenu` (`marketing-contracts.ts:57-90`) and observation (`src/farmbench/engine/observe-views.ts:1330-1335`) publish `hta_lock` and `basis_lock`, but `priceHtaContract` (`marketing-contracts.ts:725-828`) and the basis branch of `signForwardContract` (`:592-599`) post nothing. A reference scan finds the two fee helpers only in the menu, advice truth, observation and calibration definitions. See prompt 34's fee audit.

**Fix:** post the lock fees behind once keys at `price_hta`/basis signing, or remove those rows.

## Evidence

- Source symbols: `CONTRACT_FEE_BANDS`, `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, `htaShortfallCancellationFeeCentsPerBu`, `htaLockFeeCentsPerBu`, `basisLockFeeCentsPerBu`.
- Live-caller chain: roll (`advanced-systems.ts:1391`) and cancel (`:1757`) fee posts; `price_hta` (`src/farmbench/tools/registry/markets.ts:669-686`) with no post.
- No dispatcher probe was run.
