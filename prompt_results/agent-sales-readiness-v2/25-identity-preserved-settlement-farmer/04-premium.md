# Stage 4 — Premium

Question: trace `ipPremiumCents` and `identityPreservedSettlementCents`; is the cap enforced in
real cash?

## What works

- **source-verified** `identityPreservedSettlementCents` (`specialty-contracts.ts:356`) pays
  `round(quantityBu * commodityPriceCentsPerBu) + ipPremiumCents(quantityBu, premium)` when
  `passedSpec`, else `round(quantityBu * failedLotPriceCents(...))`.
- **source-verified** Its only live internal caller is `settle_specialty_contract`
  (`markets-specialty.ts:1379`); `ipPremiumCents` has no callers outside that settlement helper
  (public re-exports in `src/farmbench/public/engine.ts:570-575` and `engine-finance.ts:230-231`).
- **source-verified** The premium is capped in the live path:
  `Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, specialtyProgrammePremiumCentsPerBu(...))`
  (`markets-specialty.ts:1358-1363`), with `MAX_IP_PREMIUM_CENTS_PER_BU = 500`
  (`src/farmbench/engine/market-sale-paths.ts:723`). At least one programme publishes 800 c/bu
  (`specialty-contracts.ts:982`), so the cap actually binds rather than being cosmetic.
- **source-verified** The capped premium is posted to cash by `postSpecialtySettlement`
  (`markets-specialty.ts:1745`), not merely quoted.

## What is missing for an agent

- **source-verified** The premium is only paid when `usesPersistedGates` is true, i.e. a signed
  contract or persisted lot/field identity exists (`markets-specialty.ts:1154-1158`). A bare lot
  with no programme and no identity settles at the commodity amount with `ipPremiumCentsPerBu = 0`
  (`markets-specialty.ts:1406`). That is deliberate but means the premium is unreachable without
  first sampling a lot or signing a contract.
- **source-verified** `specialtyProgrammePremiumCentsPerBu` returns 0 for an unknown programme
  instead of throwing (`specialty-contracts.ts:1045-1056`), so a mislabelled programme silently
  zeroes the premium instead of naming the error. The settlement still refuses earlier on
  `IDENTITY_GATES_FAILED`, so this is a robustness nit.

No cap-bypass found: caller `ipPremiumCentsPerBu`/`passedSpec` arguments are echoed in
`ignoredArgs` (`markets-specialty.ts:1364-1377`).
