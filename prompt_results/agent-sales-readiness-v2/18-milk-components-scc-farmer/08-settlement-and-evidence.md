# 08 — Settlement and evidence (fixed-seed 365-day year)

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Verdict

**The mechanic is real, not cosmetic — but the 365-day year does not show a working component-dairy loop: the herd dies and the run ends bankrupt after a few dozen sales, because of the structural blockers in `findings-and-fixes.md`.**

## Probe evidence (`runtime-probed`, seed 1)

**Full-season best-effort agent** (`/tmp/probe18/full-season-v7.ts`; 6 dairy cows, used parlor, new bulk tank, seed 1; clock via `endPhase` on climate+livestock+machinery+labor+markets+finance; probe fixture sets `lactationDay=100` after purchase):

| Metric | Value |
|---|---|
| Milk sales | 14 |
| Total settled revenue | 107,355 cents |
| First sale | day 44, 9,066 c, grade `standard`, net ×0.943, fat 3.47 / protein 2.98, spoilage 0 |
| `saleBlocked` | `STANDSTILL_BLOCK 5`, `WITHDRAWAL_BLOCKED 25`, `CLINICAL_SICK 13` |
| `collectBlocked` | `withdrawal 44`, `TANK_FULL 2`, `tank_warm 27` |
| Mastitis treatments | 11 |
| `draw_machine_from_layup` calls | 90 |
| Herd state | head 0 by day ~110, health 0, scc 7,051 (dead) |
| Run end | halted day 314 (bankrupt), cash −199,700 c, NAV −178,240 c |

So value **does** land in cash when a sale clears: 14 settlements moved 107,355 c into the ledger. It is not cosmetic. But by day 30 the herd is already down to 5 head and health 50; by day 60 only 2 head; the residual NAV falls from 19.07 M to 16.77 M. The blockers are not primarily financial — they are the unreachable-loop defects.

**Settlement-is-real witnesses** (controlled probes, seed 1, all via `invokeTool`):

- Clean 500 lb sale: `sell_product` → `revenueCents 9542` (500 × 19 c/lb, net ×0.963, welfare ×1.034), cash ledger credit confirmed; `balance` delta ~9,517 after sale friction.
- Component-driven price: low components 0.865 vs reference 1.022 vs high 1.175 (per 500 lb this is e.g. 7,970 c vs 9,542 c) — real money difference.
- SCC-driven price: scc 50 → 9,542 c; scc 400 → 8,841 c; scc 800 → collect rejected (no cash).
- Cold-chain-driven price: 5 °C / 1 day uncollected → 4,541 c (vs 9,542 c clean); 6.4 °C / 2 days → revenue 0 → `INVALID_SALE`.
- `channel: 'processor'` → `receivables +9,542`, cash unchanged, `PROC-0-1-1` scheduled pickup.
- Sale calls `recordSaleReputation(state, 'processor', 9542)` → processor buyer standing +1 (+2 over 50,000 c).
- Ledger balanced assertion (`assertLedgerBalanced`) passed at the end of each probe run.

## What is broken or missing

The year-level evidence is negative in a specific, reproducible way:

1. **The herd cannot stay productive.** See F-01 (calving crash), F-02 (mastitis/withdrawal loop), F-03 (first-herd lactating claim stripped), F-04 (winter lay-up blocks the parlor). The full-season run loses its herd ~day 110 and the run is halted at day 314.
2. **Milk settlement is a dead end after the first clinical case.** `CLINICAL_SICK` / `WITHDRAWAL_BLOCKED` dominate the sale attempts (38 of 43 blocked attempts). The agent can collect and sell only while no mastitis is active; once one case appears, no sale succeeds.
3. **Buyer standing / receivables are real but only reachable on a clean sale.** This was demonstrated in the controlled probe, not in the full-year run (all 14 full-year sales were direct cash).

## Fixes

See [findings-and-fixes.md](findings-and-fixes.md). In priority order: F-01 calving crash, F-02 mastitis/withdrawal loop, F-03 first-herd lactation, F-04 winter lay-up, F-05 observation quote, F-06 spoilage clock, F-07 collect graded dump, F-09 SCC threshold unification, F-10 feed schema.

