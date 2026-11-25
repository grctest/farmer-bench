# Stage 4 — Premium

The agent needs `ipPremiumCents` and `identityPreservedSettlementCents` to pay a capped premium in real cash. **Works:** the premium is engine-derived, capped at 500¢/bu, and is the amount actually posted to cash, with caller premium/price arguments ignored.

## What works

- `ipPremiumCents(quantityBu, premiumCentsPerBu)` (`src/farmbench/engine/specialty-contracts.ts:188-200`) computes a non-negative rounded premium; `identityPreservedSettlementCents` (`:309-337`) pays `quantity × commodity price + ipPremiumCents` when `passedSpec`, otherwise `quantity × failedLotPriceCents(...)`. [[lat.md/marketing-channels#Specialty contracts]]
- The handler derives the rate from `specialtyProgrammePremiumCentsPerBu(programmeId)` and caps it with `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`src/farmbench/engine/market-sale-paths.ts:199`; `src/farmbench/tools/registry/markets-specialty.ts:1070-1075`), then calls `identityPreservedSettlementCents` (`:1088-1093`).
- `ipPayableCents = max(0, max(amount, ipSettlementCents) − oversupplyDiscountCents)` (`:1102-1105`) is the amount posted to the ledger via `postSpecialtySettlement` (`:1264-1293,1367-1385`), so the premium-bearing amount — not a flat commodity amount — is what reaches cash.
- Caller `ipPremiumCentsPerBu`, `passedSpec`, `priceCentsPerUnit` and `priceCentsPerUnit`-like keys are reported in `ignoredArgs` (`:1010,1054-1056,1076-1087`), and `settledLotPriceCents` (`:1021-1052`) derives price from lot book value/grade and the market quote. [[lat.md/enterprise-economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- **F-04:** the settlement fallback schema advertises `ipPremiumCentsPerBu` and `passedSpec` even though they are ignored; a schema-following agent may believe it can set them.
- **F-01/F-02:** the premium's predicate (`gates.allMet`) cannot be reached or fully satisfied by a schema-following agent, so in practice a conforming lot is hard to produce.
- `ipPayableCents` uses `max(amount, ipSettlementCents)`, so the explicit `contractSettlementCents` result (`:1065-1069`) can never exceed the IP settlement; the relationship between the two paths is not documented for the agent.

## How to fix

1. Remove ignored premium/price keys from the fallback schema and document the single engine-derived rate. [[lat.md/tool-domains#Schema fallbacks]]
2. Fix schema reachability and refuge/off-type evidence (F-01/F-02/F-06) so a conforming lot is actually producible.
3. Publish `ipPremiumCentsPerBu`, `ipSettlementCents` and `ipPayableCents` in the settlement result so the agent can audit the cap. [[lat.md/validity-evidence#Automated evidence assembly]]

## Evidence

`src/farmbench/engine/specialty-contracts.ts:188-200,309-337`; `src/farmbench/engine/market-sale-paths.ts:199`; `src/farmbench/tools/registry/markets-specialty.ts:1010,1021-1052,1054-1056,1065-1093,1070-1087,1102-1105`; `src/farmbench/tools/input-schema-fallbacks.json` (`settle_specialty_contract`). Probe unavailable (shared-mount EIO).
