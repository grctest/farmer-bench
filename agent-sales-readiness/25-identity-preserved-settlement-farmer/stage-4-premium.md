# Stage 4 — Premium

The agent needs a conforming lot to earn a real, capped per-bushel premium that lands in cash. That part is verified: the premium-bearing settlement amount is posted to the ledger. The defect is authority, not arithmetic — when no contract or persisted lot identity is bound, the settlement falls back to the caller's `passedSpec` boolean, so the same premium can be claimed with no identity evidence at all.

## What works

- `ipPremiumCents(quantityBu, premiumCentsPerBu)` (`src/farmbench/engine/specialty-contracts.ts:58-69`) is a live helper: its only production caller is `identityPreservedSettlementCents` (`:187`). That function returns `round(quantity × commodityPrice) + ipPremiumCents(...)` when `passedSpec` is true (`:184-189`) — the premium is added to cash, not merely reported.
- The cap is enforced in the handler: `ipPremiumCentsPerBu = clamp(callerIpPremium, 0, MAX_IP_PREMIUM_CENTS_PER_BU)` with `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`src/farmbench/tools/registry/markets-specialty.ts:787-797`; `src/farmbench/engine/market-sale-paths.ts:197`). An over-cap caller mark is appended to `ignoredArgs` (`:795-796`), and `tests/unit/tools/wave-b-premiums.test.ts:322-344` asserts absurd price and premium marks are ignored.
- `ipPayableCents = usesPersistedGates && !passedSpec ? ipSettlementCents : Math.max(amount, ipSettlementCents)` (`markets-specialty.ts:817-820`), and that amount is what `postSpecialtySettlement` posts as a balanced `cash` debit / `crop_sales` credit with `finance.cashCents` mirrored from the ledger (`:1063-1086`). So a passing lot's premium really reaches cash and therefore the holding NAV ([[lat.md/scoring#NAV and outcomes]], [[lat.md/finance#Ledger]]).
- The commodity base is engine-derived: `settledLotPriceCents` (`market-sale-paths.ts:109-192`) resolves the lot's book value/factor/index against the graded quote; `priceCentsPerUnit` passed into `identityPreservedSettlementCents` is that result (`markets-specialty.ts:744-776,809-814`).

## What is broken or missing for an AI agent

- **F-01 — caller-controlled `passedSpec` grants the premium.** `passedSpec = usesPersistedGates ? gates?.allMet === true : input['passedSpec'] === true` (`markets-specialty.ts:710-712`), where `usesPersistedGates` requires a bound contract or `lot.specialtyIdentity` (`:703-705`). A staged lot with neither, settled with `passedSpec:true`, pays `quantity×price + premium` with zero cleanout, isolation, off-type, refuge or audit evidence. The shipped test deliberately exercises this path (`tests/unit/tools/wave-b-premiums.test.ts:155-174,322-344`), and no exploit bot tests the bypass (`src/farmbench/validity/engine-exploits.ts:125-140` only checks settlement without a lot). This directly contradicts the persona's "identity gates must fail closed" rule.
- The premium rate is **caller-supplied up to the cap**, not fetched from the signed contract: `SPECIALTY_PROGRAMME_TERMS[].premiumText` is prose with no numeric rate (`specialty-contracts.ts:335-346,430-529`), and `sign_specialty_contract` stores `documents`/`deliverySlot`/`priceBasis` but no premium cents (`:317-335`). An agent can always request the 500¢/bu maximum once the gates pass; there is no programme-specific rate to audit.
- `ipPremiumCentsPerBu` is bounded but `discountCents` is an unbounded caller argument to `contractSettlementCents` (`markets-specialty.ts:780-784`; `specialty-contracts.ts:35-47`). It cannot inflate cash because `ipPayableCents` takes `max(amount, ipSettlementCents)` for passing lots (`:817-820`), but it makes the reported `settlementCents` field misleading.
- The settlement price ignores buyer reputation (`counterpartyScore` / `deliveryMissPenaltyCents` are never passed at `:744-775`), so a passing lot's premium is independent of buyer standing (stage 7, F-06).

## How to fix

- Remove the `input['passedSpec']` fallback in `markets-specialty.ts:710-712`: require an IP programme (bound contract or persisted lot identity) for any IP settlement and derive `passedSpec` from `gates.allMet` only. Keep a separate, explicitly labelled `contractKind:'commodity'` path for ordinary graded sales so `wave-b-premiums.test.ts` can be rewritten around a real contract.
- Publish a numeric `premiumCentsPerBu` (and `failedDiscountCentsPerBu`) in `SpecialtyProgrammeTerms`/the signed contract and use it instead of a caller argument; cap it with `MAX_IP_PREMIUM_CENTS_PER_BU`.
- Add an exploit probe asserting that `settle_specialty_contract` with a graded lot but no contract/identity and `passedSpec:true` does **not** pay a premium ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## Evidence

Source-verified: `specialty-contracts.ts:35-69,184-191,335-346,430-529`; `markets-specialty.ts:703-712,744-820,1063-1086`; `market-sale-paths.ts:109-192,197`; `tests/unit/tools/wave-b-premiums.test.ts:155-174,322-344`; `validity/engine-exploits.ts:125-140`. Probe limitation: F-12. [[lat.md/marketing-channels#Specialty contracts]] [[lat.md/scoring#NAV and outcomes]]
