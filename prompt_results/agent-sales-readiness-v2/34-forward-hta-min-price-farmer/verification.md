# Verification

## Fixed evidence setup

- Seed: 42 (audit brief; prompt suggests `--seed 1`).
- Ruleset: current repository.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Nothing was executed. No dispatcher probe, harness or model provider.

## Verified (source-verified)

- `sign_marketing_contract` and `price_hta` are registered (`tools/registry/markets.ts:401`, `612`).
- All five variants are accepted and persisted via `pricingVariant` (`marketing-contracts.ts:427`, `641-648`; `markets.ts:180-184`).
- Caller price args are rejected (`markets.ts:475-486`).
- `FORWARD_PREMIUM_BPS` is applied to forward offers (`marketing-contracts.ts:388-401`, `582`); `MIN_PRICE_FEE_BPS` caps the min-price fee and is charged (`604-636`).
- Settlement dispatches locked/spot/spread/floor (`marketing-contracts.ts:1086-1094`), with a Night caller (`market-system.ts:435`).
- Moisture shrink/drying and two rejection modes (`marketing-contracts.ts:1146-1216`, `1260-1268`).
- Shortfall buyback posts a payable, settles it, and schedules a lien (`1289-1384`).
- `deferredPayStorageFeeCents` has no caller (`calibrated-finance.ts:107-120`).

## Not verified

- Any full-season economic result or dispatcher success path (harness not run).

## Queries used

`rg` scoped to `src/farmbench`: `signForwardContract|settleDueForwardContracts|priceHtaContract|FORWARD_PREMIUM_BPS|MIN_PRICE_FEE_BPS|FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT|contractPricingType`; `CONTRACT_FEE_BANDS|htaRoll|htaLock|basisLock`; `deferredPayStorageFeeCents`; `htaLockFeeCentsPerBu|basisLockFeeCentsPerBu|contractFeeBandMenu`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
