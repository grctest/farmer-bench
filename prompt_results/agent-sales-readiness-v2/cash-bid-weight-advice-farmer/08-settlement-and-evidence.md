# 08 — Settlement and evidence

## Question

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the whole signal layer cosmetic?

## Evidence gathered (fixed seed 1)

### Cash and inventory (limit-order settlement, day 1 → day 2)

| Item | Observed |
|---|---|
| Lot before | `L-PROBE-CORN-2`, 1,000 bu, grade US No. 1 |
| Bid / quote | bid 452 c/bu, settle quote 460 c/bu |
| Limit placed | 300 bu at 440c threshold, `dueDay:4` |
| Night fill notice | `NOTICE-LIMIT-FILLED-SCHED-0-1-0001` |
| Ledger fill | `cash` debit 138,000 / `crop_sales` credit 138,000 |
| Ledger friction | `marketing` debit 345 / `cash` credit 345 |
| Lot after | 699 bu, grade US No. 2, value 321,540c |
| Cash delta | opening 10,000,000 → 9,997,002 after day-1 operating costs; +137,655 fill proceeds is visible in the postings |

### Spot sale (day 1 evening, same lot fixture)

`sell_spot` 100 bu at the engine quote credited `+45,885c` to cash
(10,000,000 → 10,045,885), with the caller's `priceCents: 9999` rejected as
`CALLER_PRICING_IGNORED`.

### Buyer standing (weight advice → `send_to_processing`)

A 10-head feedlot herd at 700 kg had `manage_markets action=weight` return
`advice:'sell'`, `enablingTool:'send_to_processing'`. Executing
`send_to_processing {herdId, headCount:10}` returned `payoutCents:1,464,040`,
scheduled a 14-day pickup (`scheduledId:'PROC-0-1-1'`), and moved
`processorStanding` 50 → 52. That is a realized buyer-standing effect, though
the cash lands on the pickup day.

### Report-day price move (day 90, seed 1)

Direct engine call on a seeded clock at day 90:

```
advanceMarketRhythmNight(state, clock, '1')
  corn 460 -> 459 (reportStepBps -30 bps)
  appliedReports: ['planting_intentions@0']
  NOTICE-MARKET-REPORT-planting_intentions-0
  replay -> identical prices (idempotent)
  marketRhythmStatus -> nextReport crop_progress day 190, daysUntil 100
```

### Full 365-day run status

A full — but signal-free — year run completed after the audit window:

```
bun src/farmbench/cli.ts run --seed 1 --driver noop_loop --years 1
  steps: 1304
  finalHash: 3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d
  navCents: 4249496
  exit: 0
  wall clock: 55m 16s
```

It confirms a 365-day season completes deterministically at seed 1, but
`noop_loop` never calls `manage_markets`, `sell_spot` or `place_limit_order`,
so it does not exercise the signal-driven sale loop. The slower direct
1,460-tick probe (`~1.2 s/tick`) and the 55-minute CLI year are the reason the
signal-driven full-year run was not repeated. That is a probe-cost limitation,
not a code finding: a signal-driven 365-day agent season is expensive to
re-run in a single audit pass.

To compensate, the relevant 365-day mechanics are covered by:

- `src/farmbench/engine/market-system.ts#createMarketSystem` Night branch →
  `settleLimitOrdersNight`, `settleDueProcessing`, `markFuture*`, etc.;
- `src/farmbench/engine/finance-system.ts:185` →
  `advanceMarketRhythmNight` on every Night;
- `tests/unit/engine/market-rhythm.test.ts` — **14 pass / 0 fail**;
- `tests/unit/engine/enh-wave-d-market-notices-compliance.test.ts` — 9 pass;
- relevant limit-order tests in `tests/unit/v6-markets-storage.test.ts` —
  "rejects a pledged lot before any cash moves" and "rejects severely wet
  grain before a Night fill" both pass.

## Assessment

**The signal layer is not cosmetic, but it is not causal either.** The cash
bid and weight advice drive real agent decisions that end in real cash and
buyer-standing mutations via the normal sale tools. The signals themselves
never mutate state, never alter the engine quote, and cannot be referenced in
the sale ledger memo. A 365-day year would exercise all four report days and
all limit fills, but the engine cost makes that a long-runner probe rather than
a quick check.

Evidence classes: `runtime-probed`, `test-verified`, `source-verified`.

## Remaining verification gap

- The completed 365-day run was `noop_loop` (no tool calls). A full-year *signal-
  driven* run was not completed, so the four report days, yearly roll-over and
  end-of-year valuation are verified by unit tests and direct seed-1 engine
  calls instead of a live agent season.
- No live model provider was invoked (not authorized for this audit).
