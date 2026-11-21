# Stage 7 — Profit

**Question:** does a fixed-seed 365-day diversified year beat the cap/dominance guards and produce a positive result? Intent: `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`, `lat.md/enterprise-economics.md#Enterprise economics#Ancillary income` (caps must prevent dominance, not prevent profit).

## Seed-1 result (fresh probe)

Using `createRun({ seed: '1' })` → `createSession` → `invokeTool`, enrolling one non-crop policy, running 40 in-season `u_pick` events (one 60-head event per allowed day), and recording ancillary income in each working phase up to the published phase caps, then scoring with `scoreFarmRun`:

| Metric | Value |
|---|---|
| Opening NAV (holding) | 26,586,000¢ |
| Terminal NAV (policy basis) | 31,801,753¢ |
| Profit | **+5,215,753¢ (+$52.2k)** |
| `profitable` | `true` |
| `outcome` | `completed` |
| Agritourism events | 40 OK, then `RECORD_CAP_EXCEEDED` |
| Ancillary calls | 1,095 `OK`, 0 false failures, 0 `LIMIT_REACHED` locks |
| Season ancillary income | 7,117,500¢ |

The run completes all 365 days (`yearIndex: 1, day: 1`) without a crash or an unbalanced-ledger error.

## What works now

- The diversified loop is **profitable and non-dominant**: ancillary income is capped per phase and the dominance guard emits a notice/blocks further earnings (`src/farmbench/tools/registry/finance.ts:1944-1948, 2111-2128`), yet a competent agent still nets +$52.2k. This validates the intent that caps prevent a "quit farming, take the off-farm job" exploit without making diversification unprofitable.
- DA-2 and DA-3 fixes hold across a full year: no zero-premium Night crash and no false-failure lock (the two issues that previously killed or corrupted long runs).
- Agritourism's per-day head/owner-hour caps and lifetime record cap are enforced without breaking the year; 40 events fit the season and the cap stops spam.

## What is broken or missing now

- The profit comes **entirely from ancillary work + agritourism**. Field-to-energy is `INSUFFICIENT_FUNDS` on seed 1 (36,000,000¢ needed vs 10,000,000¢ cash) and, with cash injected, has a 7.5-year payback and −13,200,000¢ one-year NAV delta; the digester is `SCALE_NOT_MET` and NAV-destructive (−2,000,000¢). The "diversified tech tree" therefore pays only through its two service businesses, not its capital enterprises. This is the documented profitability/fixed-cost calibration residual.
- An observation-only agent cannot discover the tree at season start (DA-9): the four observation opportunity slots are occupied by `poultry`, `crop`, `livestock_processing`, `herd`, and the `diversified` observation block is absent until a diversified tool has already been called. Profitability assumes the agent already knows the levers via `get_profit_levers` or prior knowledge.
- The 41st agritourism event and beyond return `RECORD_CAP_EXCEEDED` with no data explaining the 40-event lifetime cap, producing 91 failed calls in the probe (they do not lock the tool, but they waste rounds).

## Exact fixes

- To make the capital enterprises contribute inside 365 days, either add a low-capital/lease energy variant and a small-scale digester, or recalibrate `ENERGY_ECONOMICS` / digester capital in `src/farmbench/engine/diversified-enterprises.ts:72-80, 577-627`. This needs an economic-data decision.
- Surface diversified levers in the initial 4-slot observation window (DA-9 fix in stage 1) so an agent that only reads observations can find the profitable path.
- Add explanatory data to `RECORD_CAP_EXCEEDED` for agritourism (`src/farmbench/engine/diversified-enterprises.ts:278-280`) so the agent stops retrying after the 40-event cap.
- No fix needed to caps/guards themselves: they behave as documented and the year is profitable.
