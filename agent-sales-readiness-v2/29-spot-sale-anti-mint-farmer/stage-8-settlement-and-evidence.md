# Stage 8 — Settlement and evidence

The committed artifact proves that a seed-1 `sell_spot` call returned `OK`, kept the ledger balanced and produced +50,000c of cash flow, and that `place_limit_order` is notice-only (`NOT_SIMULATED`). What is missing is a per-sale reconciliation showing cash rising by exactly the engine quote minus friction, and a fixed-seed probe in this environment.

## What works

- `docs/reference/scripted-year-baseline.json:47-74` records `pulse_grain_sale`: `sell_spot` code `OK`, `ledgerBalanced:true`, `targetAccount:'cash'`, `targetValueFlowCents:50000`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `:75-93` records `limit_order_fill` with `place_limit_order` code `NOT_SIMULATED` and `targetValueFlowCents:0`, confirming the notice-only behavior. [[lat.md/events-markets#Markets and prices#Contracts and futures]]
- `:14-44` records the full year: seed 1 −470,673c (`profitable:false`), seeds 2/3 +883,993c / +1,511,275c, with profitability flags verified by `scripts/check-reference-year.ts`.
- Sale results expose enough post-sale fields to reconcile manually (`priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `grossRevenueCents`, `dryingFeeCents`, `revenueCents`, `frictionCents`, `netRevenueCents`; `markets-tool-sell-spot.ts:616-637`).

## What is broken or missing for an AI agent

- No scenario publishes the pre-sale authoritative quote beside the post-sale net, so "cash rose by exactly the engine quote minus friction" is not evidenced in the artifact. (F-03)
- No runtime probe ran here: three seed-1 attempts failed with EIO / `Script not found`, so no live `sell_spot` result envelope was captured. (F-08)
- `README.md:3` and `lat.md/validity-evidence.md:11` quote profits that disagree with the JSON. (F-09)

## How to fix

1. Extend `pulse_grain_sale` to publish `quoteCentsPerUnit`, `frictionCents`, `netRevenueCents` and the cash delta for each sale.
2. Re-run the seed-1 probe on a stable filesystem and capture the tool result plus per-sale cash/NAV deltas.
3. Re-pin the profitability prose to the committed JSON.

## Evidence

`docs/reference/scripted-year-baseline.json:14-44,47-93`; `markets-tool-sell-spot.ts:616-637`; `README.md:3`; `lat.md/validity-evidence.md:11`. Probe unavailable (EIO on `report.ts`/`smoke.ts`).
