# Stage 7 — Profit

## Intended behavior

`lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV and outcome scoring;
`lat.md/finance.md#Ledger` requires every money movement to post there; and
`lat.md/livestock-systems.md#Herd-work days` says a muster is priced and settled. The
strategy's claim is that a fixed seed rewards mustered decisions (true weights, FEC-
directed drench, cold-chain-protected treatments) and punishes blind management through
condition and treatment costs.

## What works now

- Every muster cost is a real ledger posting: `scheduleHerdWorkDay` debits `labor` and
  credits `cash` and re-derives `finance.cashCents` from `accountBalanceCents`
  (`src/farmbench/engine/herd-work.ts:126-155`). Probe: five bookings moved exactly
  10,000 cents of cash. Weigh has no extra cost at completion (`:200`); drench records a
  real treatment with a 56-tick withdrawal (`src/farmbench/engine/livestock-health.ts:32-59`),
  and trim stamps care that feeds welfare (`src/farmbench/engine/herd-work.ts:220`,
  `src/farmbench/tools/registry/animal-care.ts:487-521`).
- Weighed values reach real economic paths: cull pricing via `defaultCullPriceCentsPerHead`
  (`src/farmbench/engine/livestock-breeding.ts:136-154`; callers at
  `src/farmbench/tools/livestock/registry-livestock.ts:1202` and
  `src/farmbench/tools/registry/animal-care.ts:688`) and weight-graded processing
  (`src/farmbench/tools/registry/markets.ts:1474-1483`). The bounded weigh noise
  (`src/farmbench/engine/herd-work.ts:190-195`) cannot inflate expected cull value, which
  is the intended anti-arbitrage settlement.

## What is broken or missing now

- **HW-9 (Medium, still-open). No profitability floor.** The published fixed-seed
  reference ends seed 1 at `terminalNavCents: 20951406` against `openingNavCents:
  26586000`, i.e. **-5,634,594 cents** (`docs/reference/scripted-year-baseline.json`,
  attempt seed 1; seeds 2 and 3 also lose). `lat.md/agent-readiness.md#Post-v2 remediation
  pass (current implemented state)` records that fixed-cost/yield calibration and a
  profitability floor remain open because they require external economic data or a
  product decision. Muster sessions add costs without a priced payoff as shipped:
  - Weigh noise is symmetric (0.97..1.03), so expected cull value is unchanged and the
    1,500c fee is a net cost.
  - Drench does not clear any disease/parasite state (stage 4, HW-1), so the 2,000c
    booking plus a 56-tick withdrawal blocks sales with no health gain.
  - Trim stamps foot care, which can nudge welfare, but no muster session credits revenue.
  - The cold-chain edge only avoids a bad vaccination, and vaccine failure itself is a
    probabilistic cost avoidance, not a priced reward.
- The strategy therefore cannot beat blind management on a fixed seed: the only
  muster-driven state changes are pricing accuracy, a cosmetic resistance number and a
  withdrawal period. This is consistent with the cross-persona conclusion in
  `lat.md/agent-readiness.md`.

## Exact fixes

1. Supply external fixed-cost/yield and livestock-productivity calibration and enforce a
  profitability floor before treating this (or any) persona season as playable; this is a
  data/product decision, not a local code change (`docs/reference/scripted-year-baseline.json`,
  `lat.md/validity-evidence.md#Baselines`).
2. With HW-1/HW-2 fixed, price the health payoff: make a successful FEC-targeted drench
    measurably reduce a parasite/disease loss or mortality path, and let resistance raise
    later treatment cost, so a mustered herd out-earns a drenched-blind herd.
3. Consider crediting the weigh session through an explicit, published "condition
    assurance" value (e.g. a cull-price spread for a weighed lot) rather than a symmetric
    reading that only informs the agent.
