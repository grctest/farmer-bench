# Stage 8 — Settlement and evidence

Egg sales settle real state: cash is debited, inventory book value is credited, the margin hits `livestock_sales`, and seller reputation is updated; a failed residue test docks buyer standing and can fine cash. The published seed-1 year is profitable, but neither the artifact nor the single noop probe exercises shell quality or the guide premium, so their cash impact is source-verified only.

## What works

- Settlement is a real mutation. `sellLivestockProduct` posts a ledger entry debiting `cash` by `revenueCents`, crediting `inventory` by `bookValueCents`, and balancing the remainder to `livestock_sales` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:612-671`), then sets `finance.cashCents = accountBalanceCents(ledger,'cash')` (`:676-679`). Cash flows into NAV through the finance state. [[lat.md/enterprise-economics#Chains and sale paths]]
- Buyer standing and reputation move. Successful sales call `recordSaleReputation(state, 'processor', revenueCents)` (`:673-685`); a residue rejection docks `counterpartyStanding['livestock_buyer']` by 10 and posts a `fines` debit / `cash` credit when affordable (`:282-347`). [[lat.md/community-welfare#Counterparty reputation]]
- Channel sales settle too: `sell_direct` posts the channel premium to the ledger after the base livestock sale (`src/farmbench/tools/registry/market-channels.ts:389-399`), and adjusts standing through `directStandingDelta` in the same module.
- The committed artifact records a profitable reference year: `docs/reference/scripted-year-baseline.json:16-24` shows seed 1 profitCents 435967 (terminal NAV 21601967 vs opening 21166000), `profitable:true`, with seeds 2 and 3 also profitable (`:25-44`). The driver's egg sale at `src/farmbench/runner/scripted.ts:618-630` runs through `sell_product` and would throw if settlement failed. [[lat.md/validity-evidence#Baselines]]
- The 4-phase/365-day clock advances exactly 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`); the single seed-1 probe reported `steps:1460`. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **The artifact cannot attribute any cash to shell quality.** The scripted layer herd has no `poultryCycle`, so `eggShellQualityMultiplier` returns 1 (`registry-livestock-sales.ts:137`); the reference year's egg revenue is the flat catalog price. No committed field records an egg shell multiplier, grade, guide premium or range premium, so NAV cannot be decomposed into a quality component.
- **No receivables path for eggs.** Egg sales are spot `cash` postings (`:643-671`); `settleDueCollections` / `BUYER_DEFAULT_HAIRCUT_PCT` (`src/farmbench/engine/marketing-contracts.ts`, [[lat.md/marketing-channels#Forward contracts and collections]]) apply to forward crop contracts, not eggs. The persona's "receivables" check will find nothing for eggs — not a defect, but an expectation to document.
- **The guide/range premium never lands anywhere.** `eggPremiumMultiplier` and `RANGE_EGG_PREMIUM_PCT` have no settlement caller (F-01/F-02), so neither cash, receivables, NAV nor buyer reputation reflects them. Only the welfare multiplier is visible in `data` (`registry-livestock-sales.ts:713`).
- **Probe limitation.** The brief predicted an `EIO reading .../src/farmbench/core/rng.ts` failure; in this session `bun run farmbench run --seed 1` completed as `noop_loop` (1460 steps, `navCents` 20052656, `finalHash` 21cf24d5…). That probe exercises no `sell_product` call, so it neither confirms nor refutes shell-to-cash transmission; the single-probe budget precluded a second seeded valuation probe. See F-07.

## How to fix

- Extend `scripts/check-reference-year.ts` and `docs/reference/scripted-year-baseline.json` with a shell-quality counterfactual arm (broken vs intact) and a guide-compliance arm, recording `eggShellQualityMultiplier`, applied welfare/guide multipliers and egg revenue per arm so the NAV delta is attributable.
- Include the applied housing/egg premium and range premium in `sellLivestockProduct` result data (`registry-livestock-sales.ts:687-726`) and in `get_finance`, so an agent can verify the advertised terms landed in cash.
- When runtime probes are available, run `createRun → createSession → invokeTool('sell_product', …)` at seed 1 for both shell arms and assert the cash delta; treat the noop probe as plumbing-only evidence.

## Evidence

`src/farmbench/tools/livestock/registry-livestock-sales.ts:282-347,612-685,687-726`; `src/farmbench/tools/registry/market-channels.ts:389-399`; `docs/reference/scripted-year-baseline.json:14-45`; `src/farmbench/runner/scripted.ts:618-630`; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`; probe output recorded in the folder README and F-07. [[lat.md/validity-evidence#Baselines]] [[lat.md/marketing-channels#Forward contracts and collections]] [[lat.md/community-welfare#Counterparty reputation]]
