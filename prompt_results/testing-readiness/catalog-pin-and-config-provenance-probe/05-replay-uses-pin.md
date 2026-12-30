# 05 — Replay uses the pin

## Scope

Replay/resume reads the catalog pinned by the run, not whatever happens to be on disk later.

## Design basis

- `lat.md/provenance-integrity.md` — canonical hashing, snapshot integrity and manifest sealing require readers to re-derive rather than trust.
- `lat.md/runner-internals.md` — replay timelines are read-only and never re-invoke the model; session state is rebuilt from persisted evidence.
- `lat.md/validity.md` — replay/counterfactual paths must preserve comparability and refuse unverified inputs.

## Code reality

- `src/farmbench/cli/commands/replay.ts#runReplayResume` (line 199) loads the current catalog at line 258 and opens a session with `catalogHash: run.meta.catalogHash`.
- `src/farmbench/cli/commands/replay.ts#runReplayProbe` (line 340) reloads the catalog at line 366 and likewise passes `run.meta.catalogHash`.
- `src/farmbench/cli/commands/replay.ts#runReplay` (line 448) loads the catalog at line 509 and builds a session with the persisted run meta.
- Each of these goes through `src/farmbench/runner/dispatcher.ts#createSession` (line 416), where `assertCatalogHashMatches` (line 406) compares the persisted pin with the loaded `catalog.hash`.
- `src/farmbench/cli/commands/replay.ts#runReplayFrames` (line 57) and `runReplayDiff` (line 132) are read-only log/diff views and do not rebuild engine state, so they do not need to load the catalog.
- `src/farmbench/engine/facade.ts#stateHash` and `src/farmbench/core/canonical.ts#canonicalHash` (line 68) provide the canonical comparison used by replay equality.

## Runtime probe

In an isolated copy of `src/farmbench`:

1. Created a managed run (seed `1`, pin `052868c4…`) and wrote its manifest.
2. Ran `runReplayResume` before any edit: exit code `0`, empty stderr.
3. Edited `catalog/data/crops/corn.json` (changed `gdd.base_c`) and reloaded the catalog: hash changed to `c12ffd0a…`.
4. Ran `runReplayResume` again: exit code `1`, stderr:
   `run catalog hash 052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822 does not match loaded catalog c12ffd0afd2d315fdaf64accfecc1ef3c244e63eb986ae054b41fa25dd991ee5: replay/resume requires the catalog the run was created with`

## Observed state changes and score effects

- Replay aborts at session construction after the disk swap; no engine tick is executed and no score is produced.
- The pre-swap replay succeeded with the original pin.
- The repository catalog was never modified; the swap was performed only in the temporary copy.

## Evidence class and outcome

- `runtime-probed` (disk swap + replay exit code and error)
- `source-verified` (all replay entry points pass the persisted pin into `createSession`)
- **Outcome: PASS — replay uses the pinned catalog and fails closed when it is unavailable.**