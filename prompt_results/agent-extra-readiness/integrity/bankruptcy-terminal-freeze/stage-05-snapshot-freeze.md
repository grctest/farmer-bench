# Stage 5 - Snapshot freeze

Does a persisted terminal snapshot carry the same frozen outcome as the live run?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Snapshot basis forced when bankrupt | Yes | `src/farmbench/engine/facade.ts:399-405` | source-verified |
| Manifest basis follows scored outcome | Yes | `src/farmbench/season/attempt.ts:552-553` | source-verified |
| Terminal settlement only on forced basis | Yes | `src/farmbench/season/attempt.ts:155-160` | source-verified |
| Snapshot basis spec | Yes | `tests/unit/scoring/nav-basis.test.ts:57-69` | committed-artifact |

## Per-stage trace

- **Tool/schema**: `snapshot(run)` returns `{navCents, navBasis}` (`RunNavSnapshot`).
- **Registration/availability**: facade export; used by results/manifests.
- **Handler**: `computeNavSnapshot` picks `navBasis = isBankrupt(state) ? 'forced' : 'holding'` and prices the matching basis (`src/farmbench/engine/facade.ts:400-404`).
- **Engine mutation**: none (read).
- **Scheduler/Night caller**: attempt finalization calls `scoreFarmRun` then records the manifest (`src/farmbench/season/attempt.ts:550-572`).
- **Persisted state/invariants**: `navBasis` is a manifest field (`src/farmbench/season/manifests.ts:41`); the score carries both `openingBases` and `terminalBases`.
- **Observation/alert**: `navBasis` travels with `navCents` so a reader cannot mistake which basis it holds.
- **Ledger/NAV**: `terminalSettlementPosting` posts only when `basis === 'forced'` (`src/farmbench/season/attempt.ts:160`), so a bankrupt attempt gets the liquidation payout/ledger entries and a holding attempt gets none.
- **Source symbol**: `src/farmbench/engine/facade.ts#computeNavSnapshot`, `src/farmbench/season/attempt.ts#terminalSettlementPosting`.
- **Evidence class**: source-verified; committed-artifact for the spec.

## What works

The live run, the snapshot and the manifold all agree: a bankrupt terminal state is priced on the forced basis everywhere, and the terminal settlement is posted only on that basis. The committed spec asserts `snap.navBasis === 'forced'` and that the snapshot equals `scoreFarmRun(terminal, terminal, 'bankrupt').terminal.total` (`tests/unit/scoring/nav-basis.test.ts:65-68`).

## What is broken or missing

None found.

## Fix

None.
