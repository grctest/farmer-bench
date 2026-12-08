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

## Enhancement pass

Re-verified against current source: fee-band helpers and consumers (`calibrated-finance.ts:37-120`; `marketing-contracts.ts:57-90`, `135-140`), signing and variant persistence (`marketing-contracts.ts:404-700`), HTA lock (`marketing-contracts.ts:706-809`), Night settlement dispatch and moisture gates (`marketing-contracts.ts:1063-1270`), shortfall buyback and scheduled lien (`marketing-contracts.ts:1277-1434`), deferred collection (`marketing-contracts.ts:821-1002`), tool registration and caller-price rejection (`markets.ts:398-625`), `contractPricingType` (`markets.ts:180-184`), the Night caller (`market-system.ts:435`), and the obligation kinds (`finance/obligations-night.ts:52-57`).

Corrected: none among the findings. Invalidated: none. New: NEW-01. A stale stage reference was fixed in `stage-1-2-orientation-and-signing.md`: contract deadlines are in `namedDeadlines` (`observe-alerts.ts:489-553`), not `finance.ts:255-263` (which is now the custom-work sale marker). The `rg deferredPayStorageFeeCents` result (one hit, the definition) and the fee-band reference lists were re-run and reproduced.

Could not be re-verified: any 365-day cash/receivable outcome or dispatcher success path. No dispatcher probe was authorized (runtime not re-probed).

Queries used in this pass: `htaLockFeeCentsPerBu|basisLockFeeCentsPerBu|deferredPayStorageFeeCents|contractFeeBandMenu`, `contract_buyback_lien|buyback_lien|kind: 'contract`, `PAYABLE_SCHEDULED_KINDS`, plus reads of `marketing-contracts.ts`, `calibrated-finance.ts`, `markets.ts`, `market-system.ts`, `obligations-night.ts` and `quotes.ts`.

Evidence-class summary for the pass: source-verified for every material claim; 0 committed-artifact, 0 runtime-probed, 0 historical.
