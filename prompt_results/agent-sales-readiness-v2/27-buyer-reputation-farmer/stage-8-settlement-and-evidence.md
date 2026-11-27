# Stage 8 — Settlement and evidence

Cash, receivables and reputation settle for real, and the default haircut posts a balanced ledger. But no committed counterfactual in the reference artifact changes buyer reputation, and the prose profit figures disagree with the JSON. There is no runtime evidence that reputation or a blacklist changed realized value on seed 1.

## What works

- Spot sales post cash and update `state.reputation` through `recordSaleReputation` (`markets-tool-sell-spot.ts:497-501,612-662`); elevator sales post cash, dockage and reputation (`logistics.ts:1169-1249`); forward settlement debits/credits the ledger and updates standing (`marketing-contracts.ts:744-771,936-940`).
- Caller prices are rejected (`markets-tool-sell-spot.ts:132-144`), and neutral reputation (50) yields a 1.0 multiplier (`reputation.ts:61-64`), so default runs are unchanged. [[lat.md/events-markets#Markets and prices]]
- `docs/reference/scripted-year-baseline.json:14-44`: seed 1 −470,673c, seeds 2/3 +883,993c / +1,511,275c; `profitable` flags are verified bidirectionally by `scripts/check-reference-year.ts`. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## What is broken or missing for an AI agent

- None of the 12 `mechanicScenarios` (`docs/reference/scripted-year-baseline.json:47-335`) sets a bad buyer reputation or compares NAV after a default/blacklist.
- `README.md:3` and `lat.md/validity-evidence.md:11` quote different profits than the committed JSON. (F-10)
- Because the blacklist does not reach spot/direct/livestock tools (F-02), even a counterfactual that blacklists a buyer would show no cash difference on those channels.
- Fixed-seed probe unavailable (EIO), so no runtime reputation delta was observed. (F-09)

## How to fix

1. Add a `buyer_reputation_year` driver that sets a buyer to `blacklisted`, attempts spot/direct/elevator/livestock sales, records the result codes and publishes NAV/cash deltas.
2. Re-pin the profitability prose to the committed JSON and extend `reference:check` to compare them.
3. Re-run the fixed-seed probe on a stable filesystem and publish observed tool results.

## Evidence

`markets-tool-sell-spot.ts:497-501,612-662`; `logistics.ts:1169-1249`; `marketing-contracts.ts:744-771,936-940`; `reputation.ts:61-64`; `docs/reference/scripted-year-baseline.json:14-44,47-335`; `README.md:3`; `lat.md/validity-evidence.md:11`. Probe unavailable (EIO on `report.ts`/`smoke.ts`).
