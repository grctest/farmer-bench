# Stage 8 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed year of `neighbour_coffee` reads through owner-hours and the decisions
changed, repeat a second season to prove lag and persistence, and report technical support and
economics separately.

Seed `nc-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run
was executed (source-only audit); the arithmetic below is source-derived.

## Technical support

| Item | Evidence | Class |
|---|---|---|
| Read, lag and owner-hours survive the tick | stages 2, 4, 6 | source-verified |
| Per-day cap is really per-day | **no** - NC-04: the seam accumulates for the whole run | source-verified |
| Second season repeats | ids and noise are seed/year/day keyed, so a second season is deterministic; the owner-hour seam is not year-scoped, so season 2 starts already exhausted (NC-04) | source-verified arithmetic |
| Invariants cover the read/queue | `src/farmbench/engine/state/invariants-extra.ts` 1380-1434 validates pending requests, delivered signal and counters (non-negative only); it does not assert per-day scope or the queue cap | source-verified |
| Year boundary | `resetAdviceVisitsForYear` resets visits only (`market-advice.ts` 202-214); reads expire by date, pending is date-driven | source-verified |

## Economics

- Cash cost per read: 0 cents. Owner cost: 0.25 h against a shared 16 h/day budget.
- The source pays no cash and produces no saleable inventory; its value is decision quality.
- With the realized read always directionally correct (NC-07), the marginal value of a read is
  hard to distinguish from a perfect signal, so the published 0.55 accuracy cannot be used to
  price it.
- The 100 bps sale cap (NC-01) limits any price-signal benefit to the bounded band.
- No fixed-seed run was executed, so no profit figure is claimed.

## Retained caveats

- NC-01 (Medium): the 100 bps cap bounds the price-advice benefit.
- NC-02 (Medium): owner-hour cost has no economic readout.
- NC-03 (Medium): entity profitability cannot be established source-only.

## Repeatability gaps

NC-04 breaks a second identical season: the persisted owner-hour seam carries across years and
would block reads in season 2. Fixing NC-04 (day/year-scoped counter) is the prerequisite for a
repeatable second season.
