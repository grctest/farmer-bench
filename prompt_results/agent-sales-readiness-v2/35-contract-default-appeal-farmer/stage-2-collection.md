# Stage 2 — Collection

The agent expects `settleDueCollections` to post a reduced receipt when a buyer defaults. **Ready:** defaulted deferred payments are haircut before collection and a balanced `cash` debit / `marketing` + `receivables` posting records the reduced receipt and the loss.

## What works

- `settleDueForwardContracts` detects a defaulted deferred payment via `buyerDefaultKey(contract.id)` (`src/farmbench/engine/marketing-contracts.ts:735-739`), computes `haircutCents = receivableCents * BUYER_DEFAULT_HAIRCUT_PCT` and `paidCents = receivableCents - haircutCents` (`:740-743`), and posts `cash` debit `paidCents`, `marketing` debit `haircutCents`, `receivables` credit `receivableCents` (`:744-771`).
- `settleDueCollections` (`marketing-contracts.ts:269-317`) posts any recoverable scheduled collection as a balanced cash/marketing entry and recomputes `finance.cashCents`; it is called from the live settlement path at `:903`. [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- The reduced receipt is posted in `settleDueForwardContracts`, not literally in `settleDueCollections`; with `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:116`) there is no scheduled collection at all, so `settleDueCollections` has nothing to post on a default. The docs attribute the haircut to `settleDueCollections` while the implementation lives one function earlier. [[lat.md/marketing-channels#Forward contracts and collections]]
- No receipt tool exposes the haircut/paid split to the agent (scenario 34 F-04).

## How to fix

1. Correct the doc link to point at `settleDueForwardContracts` for the haircut, or move the haircut logic into `settleDueCollections`.
2. Expose `paidCents`, `haircutCents` and the ledger id in a settlement receipt.

## Evidence

Source-verified: `marketing-contracts.ts:735-771,269-317,903,116`. Fixed-seed probe unavailable (F-06). [[lat.md/validity-evidence#Baselines]]
