# Stage 8 - Evidence and settlement

**Question:** does a fixed-seed 365-day year show state unaffected by catalog edits, or can a held reference silently mutate stored runs?

No runtime year was executed (operator brief: static evidence only). The settlement path was traced instead.

## What works

- `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (lines 83-104) stores `canonicalHash(state)`, the catalog hash and the run-mode provenance; `verifyRunManifest` (lines 107-148) recomputes the state hash and requires the catalog hash and provenance to match.
- Result provenance pins `catalogHash` with rules and scoring hashes (`runner/results.ts` lines 552, 579, 729), and the leaderboard requires one provenance identity per board (documented in `lat.md/scoring.md` line 59 and enforced by `buildLeaderboard`).
- Season manifests carry `runConfigIdentity.catalogHash`, and resume refuses a changed value (`season/orchestration.ts` lines 57-65, 249-262).
- The archive manifest hashes the whole run directory tree (`persistence/archive.ts#buildRunArchive`, lines 139-150), and `verifyRunArchiveManifest` re-checks it.
- A physical catalog reference cannot silently mutate a stored run through the normal reopen paths: the pin is checked before the state is used (stage 5).

## What is broken or missing for an AI agent

- **The manifest can bind a terminal state to the wrong catalog (F1).** `persistScoredRun` writes the manifest from a fresh opening run, so a catalog edit during the scored run makes `verifyRunManifest` pass while the stored opening, terminal state and score disagree.
- **The catalog itself is not archived (F4).** Once the shipped catalog changes, an old run's manifest can no longer be verified against it; the hash identifies data that is not retained. Replay/resume of the archived run becomes impossible without an external checkout.
- **Replay can be blocked by detachment markers (F2).** A stored run with detached EPD content fails `createSession` in a fresh process before `replay --resume` can advance it.
- **The agent cannot see the pin (F5).** The observation has no catalog hash, so the agent cannot report or reason about the catalog its ids resolve against.

## How to fix

- Persist the real opening and catalog hash from the driver, and verify that the opening snapshot belongs to the run's catalog before writing the manifest (F1).
- Include the catalog bundle in the run directory/archive and verify its hash on read (F4).
- Persist detachment evidence or detach on reopen (F2).
- Surface a short catalog identity in the observation (F5).

## Evidence

- Source-verified: `run-manifest.ts` lines 83-148; `results.ts` lines 552, 579, 729; `orchestration.ts` lines 57-65, 249-262; `archive.ts` lines 139-150; `run.ts` lines 104-160; `run-store.ts` lines 343-361, 411-451.
- Docs-verified: `lat.md/persistence.md#Manifests and archives`; `lat.md/scoring.md` line 59; `lat.md/runner-internals.md` line 53.
