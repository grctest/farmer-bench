# Stage 10 - Settlement, ledger and NAV

Verdict: **Partially functional** (BEE-02: the fee posts in two legs and the settled amount is discounted; the prompt expects one fee = fee x hiveCount).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Acceptance posts a fee | 25% deposit: cash debit / `custom_work` credit under a once-key | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:461-500` |
| Night posts the remainder | income leg: cash debit / `custom_work` credit for `settlement - deposit` under a settlement once-key | source-verified: `src/farmbench/engine/bees.ts:1783-1910` |
| Total = fee x hiveCount | only when every hive delivers with factor 1; otherwise coverage/forage/fallout/risk discount it | source-verified: `bees.ts:1740-1800` (BEE-02) |
| Cash and NAV reflect it | cash updated from the ledger; NAV sums cash and apiary value | source-verified: `registry-apiary-contracts.ts:545-560`; `src/farmbench/engine/scoring.ts:800-890` |
| Settlement risk recorded is the one earned | the contract stores the offer string; the settlement uses its factor and records `riskMismatch` when the delivery basis differs | source-verified: `bees.ts:1795-1835` |
| Persistence across tick/year | contracts are persisted and invariant-checked | source-verified: `src/farmbench/engine/state/invariants-livestock.ts:557-620` |
| Scoring counts contracts and hive assets | apiary value is a NAV bucket; settled contracts are history | source-verified: `scoring.ts:839-842` |
