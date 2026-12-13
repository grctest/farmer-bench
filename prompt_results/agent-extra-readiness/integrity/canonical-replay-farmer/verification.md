# Verification - canonical replay farmer (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (tests/docs).

## Verified

| Claim | Evidence |
|---|---|
| Single canonical serialization with versioned domain prefix | `src/farmbench/core/canonical.ts:8`, `56-64`, `79-81` |
| `stateHash` delegates to `canonicalHash` | `src/farmbench/engine/facade.ts:447-449` |
| Envelope hash duplicates the formula (byte-identical today) | `src/farmbench/runner/dispatcher.ts:648-652` |
| `canonicalHashCached` has no production caller | `src/farmbench/core/canonical.ts:72-77`; only `tests/unit/zz-todo-v3-contracts.test.ts:1060-1084` |
| `canonicalStringifyCached` has a live caller | `src/farmbench/runner/reflection.ts:59` |
| Replay timeline deterministic, read-only, one live caller | `src/farmbench/runner/replay-cursor.ts:319-343`; `src/farmbench/cli/commands/timeline.ts:83` |
| Frames come from hash- and invariant-verified snapshots | `src/farmbench/persistence/snapshot-storage.ts:321-350`; `run-store.ts:592-617` |
| Frame diff NAV ignores the forced basis and has no basis label | `src/farmbench/runner/replay-cursor.ts:54-71`, `184-188` |
| Tool-call interval is inclusive at both ends | `src/farmbench/runner/replay-cursor.ts:262-264` |
| Manifest verification checks invariants, hash, catalog, provenance | `src/farmbench/persistence/run-manifest.ts:77-118` |
| Manifest `createdAt` is wall-clock | `src/farmbench/persistence/run-manifest.ts:64` |
| Manifest tamper test cannot isolate the invariant branch | `tests/unit/persistence/run-manifest.test.ts:30-36` |
| Archive manifest verified by rebuild | `src/farmbench/persistence/archive.ts:250-257`, `367-370` |

## Not verified

- Double-run byte comparison and a fixed-seed 365-day season: not run (re-run rules forbid
  dispatcher probes and full suites). Fixed setup if run later: seed 1, standard opening,
  scripted driver, compare state hashes, snapshot payloads and manifest fields across two runs.
- No runtime NAV-basis or tool-call-attribution observation was made; CR-01 and CR-06 are
  derived from source.

## Queries used

- `grep -rn "canonicalHashCached|canonicalStringifyCached" src tests --include=*.ts`
- `grep -n "export function buildFullReplayTimeline" ...` and its callers
- `grep -n "navDeltaCents" -B2 -A8 src/farmbench/runner/replay-cursor.ts`
- `grep -n "createdAt" src/farmbench/persistence/run-manifest.ts`
- `grep -n "scoreFarmRun" -A 40 src/farmbench/engine/scoring.ts`
- reads of `canonical.ts`, `facade.ts` (snapshot/stateHash), `replay-cursor.ts`,
  `run-manifest.ts`, `snapshot-storage.ts` (parse), `run-store.test.ts`,
  `run-manifest.test.ts`.
