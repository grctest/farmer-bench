# Stage 8 — Settlement and evidence

**Status: works at dispatcher level; full 365-day season not run (blocker).**

- Probe: `bun .../probes/probe-flower-grade-premium.ts 1` and `... 2`;
  `bun .../probes/probe-flower-grade-edges.ts 1` and `... 2`.
- Seeds: fixed `--seed 1` and `--seed 2`. Direction identical; only the seeded florist
  demand cap differs (`249` vs `211` bunches in `flowerDemandHeadroom`).
- Ledger deltas (seed 1):
  - honest `florist_a` 100 → **+64900** cash (gross 70900, labour 6000, inventory debit 100);
  - honest `florist_b` 100 → **+59200**;
  - honest `florist_c` 100 → **+49400**;
  - `settle_florist_demand` 50×stored `florist_c` → **+25350** (507 c/bunch);
  - cull to `florist_direct` → **−250** (disposal), cull to `flower_cull` → **0** (blocked).
- Symbols inspected: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
  / `#flowerEnterpriseBudget` / `#flowerEnterpriseObservation`;
  `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` settlement path);
  `src/farmbench/engine/crop-quality.ts` (flower night decay); `src/farmbench/engine/financial-lifecycle.ts`.

## What the probes show

- Grade truth, haircut and standing all reach real cash in the same sale, and the
  inventory quantity is debited (observation confirms remaining lots). Standing moves
  on `sell_direct` (50 → 53 → price 709 → 712).
- The canopy of alternate outlets is consistent on units and grade acceptance except for
  the `cull` unsound gate (H1) and the `settle_florist_demand` price divergence (H2).
- Night drivers (`advanceFlowerQuality` via `crop-quality.ts`, financial lifecycle,
  market system) read `state.clock`, the same clock the sale uses; the flower grades
  downgrade monotonically in unit tests.

## Blocker (recorded)

A full 365-day tick loop was not executed within the probe budget (operational cap: do
not run a multi-minute 365-day loop). All probe evidence is a day-1 dispatcher session on
a real `createRun({seed})` state with a real built flower cooler and state-derived lots.
The season-scale question ("does a full year show the value landing in cash") remains
unverified end-to-end; the per-tick settlement path it would exercise is verified here by
direct dispatcher probes, and `test` coverage exists in `tests/unit/flowers.test.ts` and
the flower desk specs.
