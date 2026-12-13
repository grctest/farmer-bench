# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed year of `extension_bulletin` reads through owner-hours and decisions
changed, repeat a second season, and report technical support and economics separately.

Seed `eb-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run was
executed; the table is source-derived.

## Technical support

| Item | Evidence | Class |
|---|---|---|
| Read, lag, hours survive the tick | stages 2, 4, 6 | source-verified |
| Per-day cap really per-day | **no** - EB-04 | source-verified |
| Second season repeats | ids/noise are seed/year/day keyed; the owner-hour seam is not year-scoped, so season 2 starts exhausted (EB-04) | source-derived arithmetic |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts` 1380-1434 validates the signal and counters (non-negative only); no per-day scope or queue cap | source-verified |
| Year boundary | `resetAdviceVisitsForYear` resets visits only (`market-advice.ts` 202-214) | source-verified |

## Economics

- Cash per read: 0. Owner cost: 0.25 h against a shared 16 h/day budget.
- The 3-day lag means the decision value arrives after the market/frost window may have moved;
  the read is priced information state, not a market strategy.
- Realized direction is always correct (EB-05), so the published 0.78 cannot be used to price it.
- The 100 bps sale cap (EB-01) bounds any price-signal benefit.
- No run was executed, so no profit figure is claimed.

## Retained caveats

- EB-01 (Medium): 100 bps price-signal cap.
- EB-02 (Medium): owner-hour cost has no economic readout.
- EB-03 (Medium): entity profitability cannot be established source-only.

## Repeatability gaps

EB-04 breaks a second identical season because the owner-hour seam carries across the year
boundary. Fixing EB-04 is the prerequisite for repeatability.
