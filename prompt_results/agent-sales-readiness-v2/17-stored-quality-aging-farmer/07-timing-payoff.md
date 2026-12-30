# 07 — Timing payoff: early vs late-aged vs dried-late on seed 1

All three scenarios use the same fixed seed (`--seed 1`) and the same
1,000-bu `corn_early` lot (grade `US No. 1`, 15% moisture, stored day 1) on a
real seed-1 run; every simulated day runs the real engine Night tick
(`probes/probe-full-year-fast.ts`). Day-phase ticks are skipped for runtime
cost; the settlement is through the public dispatcher (`get_spot_quote` +
`settle_elevator`).

| Scenario | Sale day | Grade | Stored loss | Qty (bu) | Quote c/bu | Grade-adj c/bu | Settlement c/bu | Cash delta (cents) |
|---|---|---|---|---|---|---|---|---|
| EARLY | 1 | US No. 1 | 0% | 1000 | 460 | 460 | 460 | 460,000 |
| LATE (no dry) | 365 | sample | 45.2% | 636 | 211 | 385 | 211 | 134,196 |
| DRIED at day 84, sold day 365 | 365 | sample | 38.1% | 605 | 238 | 385 | 238 | 143,990 |

The gap is real and lands in cash:

- Early vs late-aged: **325,804 cents** difference (460,000 → 134,196) from
  both the grade haircut (`US No. 1` → `sample`, −15%) and the 45.2% hidden
  storage-loss dock plus physical shrink (1000 → 636 bu).
- Dried-late vs late-aged: **+9,794 cents** (134,196 → 143,990) even though
  the dried lot is 31 bu smaller (605 vs 636) from the day-84 drying shrink,
  because the price per bushel is 238 vs 211. Drying at day 84 recovered
  ~27 c/bu and paused the storage-loss accumulation, but did **not** restore
  the grade: the day-365 grade is `sample` in both cases.

To isolate the grade step itself from the market path, the shorter seed-1
dispatcher probe (`probes/probe-dispatcher-aging-fast.ts`) sampled the same
lot at three points with the same 460 c/bu base market:

| Point | Grade | `gradeAdjustedMarketPriceCents` | `priceCentsPerUnit` | Hidden dock |
|---|---|---|---|---|
| Day 1 | US No. 1 | 460 | 460 | 0 |
| Day 44 (42 nights) | US No. 2 | 451 | 432 | ~19 c/bu |
| Day 84 (82 nights) | US No. 3 | 437 | 400 | ~37 c/bu |
| Day 84 after `manage_storage action=dry` | US No. 3 | 437 | 437 | 0 |

So the timing payoff is real for the **grade ladder** (460 → 451 → 437) and
the **storage-loss dock** (460 → 432 → 400), but `dry` only recovers the dock
(400 → 437), not the grade (437 remains).

## Verdict

**Working, with a caveat.** Early-vs-late and dried-vs-undried both produce
real cash differences under seed 1. The drying recovery is narrower than the
prompt's framing: it recovers the hidden storage-loss dock, not the grade
lost to stored days.

