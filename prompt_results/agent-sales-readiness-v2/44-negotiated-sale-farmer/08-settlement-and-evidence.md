# 08 — Settlement and evidence: does the value land over a year?

**Question.** Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Answer.** The *mechanic* is real (cash, lot consumption and standing all move on a seed-1 settlement). The *365-day* evidence is a **gap**: the capped season probe did not produce a lot to negotiate, so no negotiated cash was observed inside a full-year run.

## What is proven at seed 1 (day 1)

`probes/probe-negotiation-loop.output.txt`:

- opening a session persists a seeded hidden reservation (515) while the public payload hides it;
- offers persist; the agreement is engine-derived; settlement posts **real cash** (`+300,000` cents), consumes the lot (`10,000 → 9,000 bu`), keeps the ledger balanced and `finance.cashCents === ledger cash`;
- buyer standing moves `50 → 52` with derived multipliers, i.e. buyer standing is a real deliverable;
- NAV: the settlement converts a 4,600,000-cent lot (book) into 300,000 cents of cash on a 1,000-bu slice, so no value is minted or destroyed by the ledger; the `NAV` change is the usual sale margin (probe does not print NAV before/after, which is a small gap in the probe, not in the engine).

## What is NOT proven (gap — finding F-05)

Two capped season probes exist in `probes/`:

- `probes/probe-season-365-fast.ts` → `probes/probe-season-365-fast.output.txt`:
  `{"crashed":null,"events":["plant:SMOKE_RESTRICTED@110"],"finalDay":1,"harvested":false,"negotiated":false,"cornLots":[],"workOrders":[]}`
  It planted (holding with `SMOKE_RESTRICTED`), never harvested a corn lot, and the reported `finalDay: 1` shows its state read was not the advanced clock (`stateOf(session)` after `endPhase` returned a fresh run). No lot → no negotiation → `negotiated: false`.
- `probes/probe-season-365.ts` → `probes/probe-season-365.output.txt`: stopped at day 124, no settlement.

Consequence: the "negotiated agreed-price cash is reachable over a full 365-day season" claim is **not** evidenced. A clean harvest loop over a full year is required to close this (findings F-05).

## Design contract worth noting

- Sessions expire after `profile.expiry_days` (buyer profile: 5 days → opened day 1, expires day 6 — probe). `src/farmbench/engine/financial-lifecycle.ts#expireNegotiationSessions` runs on the Night sweep and leaves a notice; `observe-alerts.ts#namedDeadlines` publishes `negotiation:<id>:expiry` with `enablingTool: 'get_negotiation_status'`.
- An accepted-but-unsettled session also expires on that window (the Night sweep calls `expireNegotiationSession` which expires `accepted` too), so an agent that negotiates but delays settlement can lose the deal. This is a real failure mode to plan around.

## Status

- Evidence class: `runtime-probed (seed 1, day 1)` for the mechanic; `gap` for a full 365-day season
- Outcome: **mechanic real; season-level evidence missing**

