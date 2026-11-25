# Stage 7 — Evidence

The agent compares cash, receivables and standing across the default and enforced runs. **Partly ready:** standing is observable through a dedicated tool and in settlement result data, and cash postings are real, but no committed two-run comparison exists and the two standing stores still disagree.

## What works

- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:222-242`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`; `settle_elevator` returns `buyerStanding`, `buyerReputationScore`, `revenueCents`, `netRevenueCents` and `settlementCents` (`src/farmbench/tools/registry/logistics.ts:1287-1359`).
- Cash and receivables are NAV buckets in `src/farmbench/engine/scoring.ts`; ledger postings are balanced and recompute `finance.cashCents` (`logistics.ts:1169-1230`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- No committed artifact compares a default run with an enforced run; `docs/reference/scripted-year-baseline.json` has no `delivery_enforcement` scenario, and the scripted driver calls `sell_spot {scheduleHaul:true}` with no enforcement flag (`src/farmbench/runner/scripted.ts:721-725`).
- Standing written by `applyDeliveryWindowMisses` lives in `counterpartyStanding` (`market-system.ts:697-704`) while priced reputation lives in `state.reputation` (`src/farmbench/engine/reputation.ts:95-112`); the two tools can report different "standing" after a miss.

## How to fix

1. Commit a paired seed-1 artifact with cash, receivables, terminal NAV, buyerScore and standing for default vs enforced runs, and add a V-gate row for the pair. [[lat.md/validity#Publication gates]]
2. Reconcile the two standing stores behind one read view used by both quote paths. [[lat.md/community-welfare#Counterparty reputation]]

## Evidence

Source-verified: `market-channels.ts:222-242`; `logistics.ts:1169-1230,1287-1359`; `market-system.ts:697-704`; `reputation.ts:95-112`; `scripted.ts:721-725`; `docs/reference/scripted-year-baseline.json`. Fixed-seed probe unavailable (F-08). [[lat.md/validity-evidence#Baselines]]
