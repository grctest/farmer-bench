# Stage 4 - Premium

Question: trace `ipPremiumCents` and `identityPreservedSettlementCents`; is the cap enforced in real
cash?

**Verdict: PARTIAL.** The premium is computed, capped at the one live caller and paid in cash. The
helper itself does not cap, the cap is unit-blind, and the premium is not bound to the contract,
crop or unit that the programme describes.

## Design intent (lat.md)

- `lat.md/marketing-channels.md` (Specialty contracts): `contractSettlementCents` settles delivery
  and `ipPremiumCents` prices identity preservation; the premium is `quantityBu x
  premiumCentsPerBu` with the published ceiling `MAX_IP_PREMIUM_CENTS_PER_BU` (500 c/bu).
- `lat.md/compliance-trade.md`: `identityPreservedSettlementCents` adds a per-bushel premium for a
  conforming lot and falls back to the failed-lot price otherwise.

## What the code does (source-verified)

- `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents(quantityBu, premiumCentsPerBu)` is a
  plain `round(quantity x premium)`; the **only** live caller is
  `#identityPreservedSettlementCents`, and its only live caller is
  `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`.
- `#identityPreservedSettlementCents` takes `{quantityBu, commodityPriceCentsPerBu,
  ipPremiumCentsPerBu, passedSpec}`. When `passedSpec` it returns `round(q x price) +
  ipPremiumCents(q, premium)`; otherwise `round(q x failedLotPriceCents(price))`. It never reads
  `MAX_IP_PREMIUM_CENTS_PER_BU`, `specialtyIdentityGates`, or any individual gate.
- The cap is applied only at `markets-specialty.ts` lines 1354-1359:
  `ipPremiumCentsPerBu = min(500, specialtyProgrammePremiumCentsPerBu(programmeId)) /
  (oilseedLbPerBu ?? 1)` and only when `usesPersistedGates`; otherwise it is `0`.
- `passedSpec` is `usesPersistedGates && gates.allMet === true` (line 1228). `usesPersistedGates`
  requires a contract **or** a lot/field identity (lines 1150-1154).
- The payable `ipBaseCents` is `ipSettlementCents` only when `usesPersistedGates`; otherwise it is
  `contractSettlementCents(quantity, price, discount)` (line 1402).

## Seed-1 probe (injected harvested corn lot)

```
SAMPLE: OK {"approvedSku":true,...,"allMet":true}
SETTLE: OK {"cashDelta":48500,"payableCents":48500,"priceCentsPerUnit":460,
            "ipPremiumCentsPerBu":25,"settlementUnit":"bu",...}
```

100 bu x 460 c market = 46,000 c, plus 100 bu x 25 c premium = 2,500 c, posts 48,500 c to cash.
A separate seed-1 run with **no contract at all** returned the same `+48,500` with
`contractId: null` and `signedSpecialtyContracts: null`.

## What is broken or missing

1. **No cap in the authority.** `identityPreservedSettlementCents` is exported on the public engine
   barrel and can be called by any other outlet; it will pay an uncapped premium. The cap exists
   only in one tool file.
2. **The cap is unit-blind.** It is a per-bushel ceiling applied to whatever the lot unit is.
   `premium_alfalfa` publishes 800 c/tonne but settles `min(500, 800) = 500` per lot unit, and
   `specialtyProgrammeUnit` returns `'bu'` for every programme except the florist one. `ware_potato`
   (per cwt) and `fresh_pumpkin` (per lb) are likewise reported as bushel settlements.
3. **The premium is not tied to a contract.** With lot identity present, `contractId` is optional;
   documents and shortfall are then skipped. The probe above settled with no contract.
4. **The premium is not tied to a crop or programme unit** for non-flower lots: the
   `specialtyProgrammeAcceptsCrop` check runs only inside the florist/flower branch
   (`markets-specialty.ts` lines 1091-1118).
5. **A conforming lot can lose the premium after the seed is planted** because the seed inventory
   lot is consumed (see Stage 8).

## Fixes

1. Move the cap into `identityPreservedSettlementCents` (or a single `ipPremiumCents` wrapper) so
   every caller is capped, and assert the programme unit matches the lot unit before conversion.
2. Require a signed contract (or an explicitly published contract-free programme) for any premium;
   make `contractId` mandatory whenever a premium programme is claimed.
3. Enforce `specialtyProgrammeAcceptsCrop` for every programme, not only flowers, and store a
   per-programme `unit` so `settlementUnit` is truthful.
4. Persist approved-SKU/purity/refuge/audit evidence on the plant order or the harvested lot so it
   survives seed consumption.
