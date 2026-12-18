# Stage 8 — Settlement and evidence over a fixed-seed year

Question: does a fixed-seed 365-day year show any fill landing in cash,
receivables, NAV or buyer standing, or are both price surfaces cosmetic?

Design references: [[validity#Publication gates]],
[[validity-evidence#Baselines]],
[[scoring#NAV and outcomes]],
[[season-workflows#Planning]].

## Constraint

The operator forbids running the test suite or any tests in this re-run, and a
365-day realism run is heavy ([[validity#Calibration and performance]] records
a multi-second Night tick). No 365-day probe was run. This stage is therefore
answered from committed artifacts, scripted-scenario definitions and the
targeted probes in earlier stages.

## What the evidence shows

**Limit-order surface**

- The Night settlement is real code with real postings (stage 7; probe P2:
  `+40,000c`, lot `1000 → 900`, `LIMIT_ORDER_FILLED`, buyer standing recorded).
- But no committed fixed-seed artifact demonstrates a fill:
  - `docs/reference/scripted-year-baseline.json` contains no `LIMIT_ORDER`
    notice (a text search finds none), and all three reference seeds are
    unprofitable ([[validity-evidence#Baselines]]).
  - `tests/golden/canary-hashes.ts` covers only 24 no-op ticks and no order.
  - The scripted sales-mechanic scenario named `limit_order_fill`
    (`src/farmbench/runner/scripted.ts`, lines 735–743) only calls
    `place_limit_order`; its test asserts `targetValueFlowCents === 0` and
    that the only tool code is `place_limit_order: OK`
    (`tests/unit/runner/p0-driver-evidence.test.ts`, lines 75–83). It is
    deliberately excluded from `SALES_MECHANIC_CORE_SCENARIOS`
    (`scripted.ts`, lines 62–65), which is the set asserted to move positive
    target value.
  - The only executable proof of a cash-moving fill is the engine unit test
    `tests/unit/engine/p0-markets-core-integrity.test.ts` (lines 282–339),
    which builds a state and calls `settleLimitOrdersNight` directly.
- Conclusion: the fill is **not cosmetic**, but a full-season agent would be
  running on a mechanism whose end-to-end 365-day evidence does not exist.
  The observation-side crossing flag can even tell it the wrong thing (F04).

**Base-price surface**

- Probe P6 shows a live 460c corn quote carrying `catalog:corn#provenance.economics`
  with confidence `low` and evidence status `untracked`; no register row
  covers it (stage 5). The number is real and moves settlement, but its
  "provenance" is a label with nothing behind it.

## What is broken or missing for an AI agent

1. **No 365-day fixed-seed evidence of a limit fill (Low, F14).** The named
   scenario proves intent only and the reference/golden artifacts contain no
   limit order at all.
2. **The price surfaces are asymmetric in evidence quality.** The fill has
   unit-test and probe proof but no season artifact; the base price has a
   provenance id but no register backing.
3. **A season-long agent has no safe order management.** With no cancel path
   (F02), a capped/pruned observation (F02) and a duplicate-id crash (F01),
   the order book can outlive the agent's ability to see or manage it.

## How to fix

- Add a scripted/reference scenario that actually fills a limit order (place
  at a crossing limit with a future expiry, run through a Night) and assert
  `targetValueFlowCents > 0`; then include it in
  `SALES_MECHANIC_CORE_SCENARIOS` so `p0-driver-evidence` covers it.
- Commit a bounded golden/probe artifact containing one `LIMIT_ORDER_FILLED`
  notice with its cash delta, so a season-level regression is visible.
- Add register rows and a calibration band for crop base prices (stage 5), so
  the provenance surface has evidence behind it rather than a tag.
- Fix the order-management defects (F01, F02, F04, F05, F07, F08) before
  claiming the limit-order tech tree is agent-ready.
