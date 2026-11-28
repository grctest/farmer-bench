# Stage 5 — Snapshot freeze

Does a persisted terminal snapshot carry the same frozen outcome as the live run?

**What works (`source-verified`).** `facade.ts#snapshot` (`:367-393`) computes `navBasis = isBankrupt(run.state) ? 'forced' : 'holding'` and uses `forcedLiquidationNav(run.state)` for bankrupt states (`:375-379`); `buildObservation` derives `navCents` from the same `isBankrupt` check (`observe.ts:2567-2569`). Snapshot and live scoring therefore agree on the forced-liquidation basis.

**What is broken/missing (`source-verified`).** `state_snapshot` rows store `state_json`/`state_hash` only (`migrations.ts:23-30,117-124`); there is no explicit `outcome`/`terminalReason` column, so a reader must recompute `bankruptcyReason` from the decoded state. See F3.

**Fix.** Add `outcome`/`terminalReason` to `RunNavSnapshot` and to the persisted score schema so `readRun` can expose them directly. See F3 in `findings-and-fixes.md`.
