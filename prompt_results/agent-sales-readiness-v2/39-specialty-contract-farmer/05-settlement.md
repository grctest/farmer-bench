# Stage 5 — Settlement

Question: does `identityPreservedSettlementCents` post the programme premium to cash or a receivable?

## What works

- **source-verified** `identityPreservedSettlementCents` (`specialty-contracts.ts:356`) pays commodity value plus `ipPremiumCents` when `passedSpec`, else the failed-lot price.
- **source-verified** It is called by `settle_specialty_contract` with `passedSpec = usesPersistedGates && gates.allMet` (`markets-specialty.ts:1232`, `:1379-1384`).
- **source-verified** The premium per bushel is `min(MAX_IP_PREMIUM_CENTS_PER_BU=500, programme premium)` (`:1358-1363`), and `postSpecialtySettlement` posts a balanced `cash`/`crop_sales` entry (plus certification premium) (`:1745-1800`). Settlement is cash, not a receivable.
- **source-verified** The settlement consumes the lot quantity before posting.

## What is broken

- **source-verified** A programme premium of 800 c/bu exists (`specialty-contracts.ts:982`), so the 500 cap binds; the agent is not told the uncapped premium or that the cap applied.
- **source-verified** There is no receivable variant, so a specialty contract cannot model deferred payment.

Fix: report `premiumCapApplied` and the uncapped premium in the settlement result.
