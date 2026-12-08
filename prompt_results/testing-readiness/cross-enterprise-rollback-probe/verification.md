# Verification

## Evidence setup

- Seed: 42 (fixed evidence setup; the prompt suggests `--seed 1`, the shared brief fixes 42).
- Ruleset: current (`realism_v1`).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime: **not re-probed**. No model provider, `bun test`, check chain or lat CLI was run.
- Evidence classes used: source-verified. No runtime-probed or committed-artifact claims.

## What was verified

- Batch snapshot is taken before the first call: `dispatcher.ts:1698`.
- Full seam list captured/restored: `session-snapshot.ts:11-35`, `102-160`.
- Failure path restores then charges a round then breaks: `dispatcher.ts:1717-1740`.
- Durable prefix truncation and watermark reset: `run-store.ts:1042-1113`.
- NAV/hash recomputation after restore: `dispatcher.ts:644-669`, `1756-1782`.
- Idempotency restore prevents cached-failure retry: `session-snapshot.ts:135`.
- Deliberate monotonic guards and round charge are documented in
  `lat.md/runner-internals.md#Session snapshots and perturbation`.

## What was not verified

- No live two-enterprise batch was executed (runtime not re-probed).
- No injected handler exception was driven through a real session; the source path is
  read, not run.
- Provider-path retry behavior was not exercised.

## Search queries used

- `rg -n "invokeBatch|batchIdempotency|snapshotSessionMutable|restoreSessionMutable" src/farmbench/runner`
- `rg -n "session\\.run(\\s*=|\.state\\s*=|\.transcript)" src/farmbench/runner`
- `rg -n "function snapshotCached|snapshotCache|function chargeSessionRound|checkpointRun" src/farmbench/runner/dispatcher.ts`
- `rg -n "async function invokeToolInternal|catch \\(|try \\{|throw " src/farmbench/runner/dispatcher.ts`
- `rg -n "interface GridWorld|gridWorld\\s*[:=]|rollupCache" src/farmbench`

## Evidence summary

All five probe points (mint observed, atomic undo, no stranded output, guaranteed retry,
NAV unchanged) are satisfied by source. The two non-rollback seams are intentional.
Verdict: **Fully functional**, 0 findings.

## Enhancement pass

Re-verified the existing report against current source; no claim needed correction.

- Re-verified: `invokeBatch` snapshot-before-loop at `dispatcher.ts:1698`; failure
  branch restore -> charge -> break at `dispatcher.ts:1717-1740`; rolled-back envelope
  rewrite at `dispatcher.ts:1783-1795`; NAV/hash correction at `dispatcher.ts:1756-1782`;
  `SessionMutableSnapshot` seam list and restore at `session-snapshot.ts:11-35`,
  `102-160`; durable truncation and watermark reset at `run-store.ts:1042-1124`;
  idempotent ledger/event re-persistence at `snapshot-storage.ts:142-230`;
  `computeNav`/`assembleNav` at `scoring.ts:674-783`; `canonicalHash` at
  `canonical.ts:56-64`.
- Not re-verified: any live two-enterprise batch, injected handler exception through a
  real session, or provider retry path. Runtime not re-probed (no dispatcher probe
  authorized).
- Read queries used: direct reads of `runner/dispatcher.ts`, `runner/session-snapshot.ts`,
  `runner/session-commit.ts`, `persistence/run-store.ts`, `persistence/snapshot-storage.ts`,
  `engine/scoring.ts`, `core/canonical.ts`, `engine/spatial/grid-tick.ts`, plus
  `lat.md/runner-internals.md#Session snapshots and perturbation` and
  `lat.md/finance.md#Ledger`.
- Evidence classes: source-verified only; no committed-artifact, runtime-probed or
  historical claims. Counts: confirmed 3, corrected 0, invalidated 0, new 0.
