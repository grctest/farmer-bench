# Stage 7 — Profit on a fixed-seed 365-day diversified year

The question is whether the diversified strategy, run through the public tool surface with a fixed seed, clears the cap/dominance guards and yields a positive result. It does, but the result depends on a workaround for DA-1 and comes from ancillary work + agritourism, not from the capital enterprises.

## Probe setup

- `createRun({ seed: '1' })` → `createSession` → `invokeTool` only; no live provider. Opening state cloned before any mutation.
- Day 1: `enroll_insurance({ insuredAcres: 10 })` (now RMA-derived, non-zero premium — the DA-2 workaround) plus `enroll_non_crop_policy`, because the current agritourism gate requires a **crop** policy for >20 heads (DA-1).
- Every morning/afternoon/evening: one `record_ancillary_income({ rateCents: 5000, units: 100 })` call sized above the phase cap (no `clientId` rotation needed now that DA-3 is fixed), then `end_phase`; `end_day` on reflection.
- Days 150–280: one 60-head `u_pick` `offer_agritourism` call per day.
- No crop planting, no energy conversion (unaffordable), no digester (herd gate).
- Scored with `scoreFarmRun(opening, terminal)` (`src/farmbench/engine/scoring.ts:337-372`).

## Result

| Metric | Value |
|---|---|
| Opening NAV (seed 1) | 27,486,000¢ ($274,860) |
| Terminal NAV | 32,927,250¢ ($329,273) |
| **Profit** | **+5,441,250¢ (+$54,413), `profitable: true`, `outcome: completed`** |
| Final cash | 15,453,250¢ |
| Agritourism events | 40 (the lifetime record cap reached) |
| Agritourism in-season failures | 91 (`RECORD_CAP_EXCEEDED` after the 40th event) |
| Ancillary calls | 1,092 — **all `ok:true`**; 0 failures, 0 `LIMIT_REACHED` locks |

This confirms the loop is end-to-end executable for a full year and that a diversified-only farm is profitable on seed 1. The result is cleaner than v1's: the 1,459 `ok:false` ancillary results are gone (DA-3 fixed), and the day-200 zero-premium crash is gone (DA-2 fixed).

## Did it "beat" the guards?

- **Phase caps:** yes, hit every day, but nothing stops repeated per-day calling; the caps bound each call/phase, not the season (`src/farmbench/engine/ancillary-income.ts:21-36`).
- **Dominance guard:** `ancillaryDominanceGuard` flagged `dominanceTripped: true` on every capped call but never blocked anything (`ancillary-income.ts:174-179`; `src/farmbench/tools/registry/finance.ts:1614`). It is advisory, not a guard (DA-5).
- **Agritourism record cap:** 40 events reached; no per-day head/owner-hour limit, so this is a soft cap (DA-7).
- **NAV/dominance structure guards:** no issue — the year completes with `completed` outcome and positive profit.

## Important caveats

1. **The profitable result still depends on the DA-1 workaround.** An agent that follows the documentation and enrolls only the advertised non-crop policy gets `INSURANCE_REQUIRED` for any >20-head event; the probe only succeeded because a crop policy was also enrolled. Fixing DA-1 should preserve profitability while removing the redundant crop policy.
2. **The capital enterprises are absent from the profit.** Energy conversion was `INSUFFICIENT_FUNDS` (36,000,000¢ needed vs 10,000,000¢ cash) and the digester was `SCALE_NOT_MET` (60 head at day 1, 0 by day 200). "Diversified" profit here means agritourism + ancillary work, not solar/wind/biogas (DA-4, DA-7).
3. **Benchmark context.** The root `README.md:3-7` states the shipped scripted driver is not reliably profitable and FarmBench is not yet a proven-playable scored benchmark. The general fixed-cost/yield calibration gap remains open (`agent-readiness/implementation-status.md:181-184`): the reference crop year loses ~$50k/yr and no profitability floor was added. That this persona is profitable by out-earning crop farming through uncapped-by-season ancillary work is a balance signal, not a generality or profitability guarantee.
4. **One seed only.** This is functionality evidence, not a multi-seed claim.

## Exact fixes

- Fix DA-1 first, then rerun this exact probe **without** the crop policy to confirm a documentation-following agent reaches the same scored profit.
- Add a per-season ceiling or real dominance enforcement (DA-5) if a diversified-only strategy is not intended to out-earn crop/livestock farming.
- Publish the capital enterprises' one-year NAV deltas (DA-4, DA-7) so an agent can rationally skip them rather than burning rounds.

**Evidence:** full-year seed-1 dispatcher probe scored with `scoreFarmRun`; `scoring.ts:337-372`; `ancillary-income.ts:21-36, 174-179`; `finance.ts:1614, 1770-1782`; `README.md:3-7`; `implementation-status.md:181-184`. See [findings-and-fixes.md](findings-and-fixes.md) DA-1, DA-2, DA-3, DA-4, DA-5, DA-7.
