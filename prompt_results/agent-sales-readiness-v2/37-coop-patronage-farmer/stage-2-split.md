# Stage 2 — Split

The published constant `PATRONAGE_CASH_PCT` must drive the actual posting path, and the split must pay exactly half cash and half equity. Current source binds both.

## What works

- `PATRONAGE_CASH_PCT = 0.5` (`src/farmbench/engine/coop.ts:12`) is the default argument of `patronageSplitCents` (`:32-35`) and, crucially, is imported and passed explicitly by `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:9,61`). The v1 finding that the Night path hardcoded `0.5` and bypassed the constant is resolved.
- `patronageSplitCents` validates finite non-negative totals and a cash share in `[0,1]` (`coop.ts:36-41`) and returns `cashCents = round(total × cashPct)` with `equityCents = round(total) − cashCents` (`:42-47`), so the two legs always reconcile to the total.
- The split's cash leg is posted `cash` debit / `coop_patronage` credit (`transfers-night.ts:65-80`) and the equity leg `coop_equity` debit / `owner_equity` credit (`:81-100`); state equity and `cashPatronageCents` are incremented from the same split (`:104-115`). [[lat.md/community-welfare#Community and welfare#Cooperatives]]
- Unit coverage asserts the 50/50 behaviour (`tests/unit/engine/lender-cooperative-label-constraints.test.ts:212-220`).

## What is broken or missing for an AI agent

- The distribution total is `coopPatronageCents(eligibleCents, 0.005)` (`transfers-night.ts:59`) with a literal 0.5% rate that is not published through a named constant or read tool. An agent cannot verify the split basis from the tool surface.
- The equity leg reaches the `coop_equity` ledger asset and state equity, but `get_coop_equity` can still report a caller-supplied face value (stage 3), so the "half equity" figure seen through reads can disagree with the posted half.
- `patronageCents` and `retainedMarginCents` (`coop.ts:51-76`) are published calculators with no production callers (only tests/barrels), so a planner using them may size a distribution with a function the Night path never calls.

## How to fix

1. Publish `PATRONAGE_RATE` next to `PATRONAGE_CASH_PCT` (`coop.ts:12`) and use it at `transfers-night.ts:59`; expose both through `get_coop_status`.
2. Route `coopPatronageCents` through `patronageCents` or remove the dead helper.
3. Make `get_coop_equity` state-derived (stage 3) so the reported equity half matches the posted half. [[lat.md/finance#Ledger]]

## Evidence

`coop.ts:12,32-48,51-76`; `transfers-night.ts:9,54-61,65-115`; `tests/unit/engine/lender-cooperative-label-constraints.test.ts:212-220`; grep of `src/` finds no production caller for `patronageCents`/`retainedMarginCents`. Source-verified; probe unavailable. [[lat.md/community-welfare#Community and welfare#Cooperatives]]
