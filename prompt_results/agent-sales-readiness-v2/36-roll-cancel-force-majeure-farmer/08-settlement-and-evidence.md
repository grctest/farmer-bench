# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** Roll and cancel fees land in cash through balanced ledger entries, and the cancel spread posts real cash either way (`advanced-systems.ts:1460-1490`, `:1790-1850`). Force-majeure relief later posts a reconciliation to cash (`marketing-contracts.ts:1030-1070`).
- **source-verified** All three paths are reachable in one season after signing a forward contract (delivery day can be this year).
- **committed-artifact** `lat.md/marketing-channels.md#Forward contracts and collections` documents the fee bands, buyback and relief semantics.

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session; no paired lens isolates roll/cancel/relief in the lifecycle drivers.
- **source-verified** Force-majeure relief depends on filing, which itself depends on non-trafficable fields; a normal seeded run may not produce them.

Verdict: real money when invoked; not independently evidenced by a committed counterfactual.
