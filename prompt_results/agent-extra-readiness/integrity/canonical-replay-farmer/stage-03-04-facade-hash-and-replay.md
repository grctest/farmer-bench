# Stages 3-4 - Facade hash and replay timeline

Lens: does `stateHash` delegate to canonical hashing, and do replay frames reproduce the run
deterministically?

## Stage 3 - Facade hash

**What the code does.** `src/farmbench/engine/facade.ts#stateHash` is
`return canonicalHash(state)` (`facade.ts:447-449`) with the comment "without a stale identity
cache". `snapshot(run)` (`facade.ts:435-443`) uses it for `RunSnapshot.stateHash`, and the
dispatcher envelope uses `envelopeStateHash`, a local copy of the same formula
(`dispatcher.ts:648-652`).

**Verdict.** Works: no divergent path. Two copies of the domain string exist (CR-03).

## Stage 4 - Replay timeline

**What the code does.**

- `buildFullReplayTimeline` (`replay-cursor.ts:319-343`) merges day logs, events and the
  transcript, then sorts by `tick`, then `seq`, then id. It re-executes nothing and never
  exposes the seed. Its only caller is the `timeline` CLI (`cli/commands/timeline.ts:83`).
- `openReplayCursor` (`replay-cursor.ts:75-102`) builds frames from committed snapshots, each
  carrying `stateHash` from `parseSnapshotRow`, which recomputes the canonical digest and
  rejects a mismatch (`snapshot-storage.ts:321-350`).
- `diffFrames` (`replay-cursor.ts:176-192`) reports cash/NAV deltas, ids and lot/work-order
  deltas; `diffFramesWithToolCalls` (`:258-276`) attributes provider turns to the interval.

**Findings.**

- CR-01: `navDeltaCents` always uses holding `computeNav` (`replay-cursor.ts:184-188`), while
  terminal snapshots and scoring use forced-liquidation NAV when bankrupt
  (`facade.ts:399-406`, `scoring.ts:1326-1351`). `FrameDiff` has no basis label
  (`replay-cursor.ts:54-71`).
- CR-06: tool-call attribution is inclusive at both ends
  (`ref.tick >= from.tick && ref.tick <= to.tick`, `replay-cursor.ts:262-264`), so a turn at a
  shared frame tick is listed in two adjacent diffs.

**Verdict.** Frames are deterministic and hash-verified; the diff view has two attribution
defects that do not affect the sealed hashes.
