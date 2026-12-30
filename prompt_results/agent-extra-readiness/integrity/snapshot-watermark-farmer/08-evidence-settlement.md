# 08 — Evidence and settlement

## Stage question

Does a fixed-seed 365-day year show cursors advancing once, or can rollback or
replay rescan drop records?

## Evidence gathered in this pass

### `runtime-probed` (fixed seed `1`, 4 simulated days through the dispatcher)

- 16 phase/day commits; every single one left
  `posting_watermark === state.ledger.postings.length === ledger rows`
  (see `probes/probe-watermark.seed1.out`).
- 17 snapshots, 0 duplicate ticks, 0 duplicate diff-added postings.
- Commit retry: no snapshot duplication, no cursor double-advance.
- Rollback + rescan: snapshot stream restored; cursor restored to 40; 7 ledger
  rows retained beyond the cursor (orphans).
- Nightly mode: cursor advances only at the night snapshot (2 → 2 → 19), so the
  once-per-commit guarantee is phase-mode-specific.

### `committed-artifact` (year-scale reference)

- `docs/reference/scripted-year-baseline.json`, `seeds: ["1","2","3"]`:
  seed 1 → `outcome: completed`, `openingNavCents: 35110638`,
  `terminalNavCents: 12064668`, `profitCents: -23045970`,
  `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
  This confirms a full 365-day run settles without harness error, but **the
  reference artifact records no append watermarks or cursor facts**, so it cannot
  confirm once-per-commit advancement for a year.
- `docs/reference/consequence-wheat-730d-baseline.json` similarly carries
  outcome/hash/NAV facts but no cursor data.

### Limitation (recorded)

A full 365-day live dispatcher year was not executed: the simulator costs
roughly 10 s+ per simulated day in this environment (a 4-day probe took ~2 min
including setup). Year-scale evidence is therefore limited to source invariants,
the 4-day fixed-seed probe, the committed seed-1 reference artifacts, and the
persistence unit test `tests/unit/persistence/integrity.test.ts:186`.

## What the year-scale evidence does and does not show

- **Shows:** the shipped 365-day baseline completes and produces a stable final
  hash; the per-commit cursor logic in the same code path is exercised by the
  4-day probe and the unit test.
- **Does not show:** a full-year watermark trace, or that a year-long run never
  hits a rollback/rescan, because the reference baseline does not publish
  cursors. Adding `postingWatermark`/`eventWatermark`/`snapshotCount` to the
  reference-year baseline would close that gap cheaply.

## Settlement relevance

Scoring (`scoreRunAtStop`) reads the opening and terminal snapshots, not the
append cursor, so a cursor drift does not, by itself, corrupt NAV. The risk is
limited to:
- evidence/audit surfaces that read the normalized ledger/event table
  (`readLedgerEvidence`, dashboard), which can show orphan rows after a rollback;
- an agent's inability to confirm commit progress during the loop.

## Fix

- Emit cursor facts into the reference-year baseline (and any season attempt
  manifest) so year-scale watermark behavior is auditable without re-running the
  simulator.
- Implement the rollback-pruning fix from
  [findings-and-fixes.md](findings-and-fixes.md) F2.

