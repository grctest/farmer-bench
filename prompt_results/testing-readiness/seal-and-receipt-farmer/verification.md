# Verification

## Environment and method

- Workspace: `/workspace/farmer-bench` only.
- Mode: unattended, source-only audit. No app run, dispatcher probe, model
  provider, test suite or `lat check` chain (per `_rerun/RULES.md`).
- Evidence class: source-verified by reading the cited files; runtime "not
  re-probed".
- Mount health: no EIO errors on this prompt's paths.

## Sources read

- Design docs: all non-test `lat.md/*.md` plus `README.md`; most relevant here:
  [[lat.md/provenance-integrity.md]], [[lat.md/persistence.md]],
  [[lat.md/persistence-formats.md]], [[lat.md/marketing-channels.md]],
  [[lat.md/livestock-systems.md]].
- Source: `src/farmbench/runner/results.ts`,
  `src/farmbench/season/manifests.ts`, `src/farmbench/season/attempt.ts`,
  `src/farmbench/season/reports.ts`, `src/farmbench/validity/disclosure.ts`,
  `src/farmbench/persistence/archive.ts`,
  `src/farmbench/engine/elevator.ts`,
  `src/farmbench/engine/livestock-movements.ts`,
  `src/farmbench/engine/state/invariants-livestock.ts`,
  `src/farmbench/tools/registry/logistics.ts`,
  `src/farmbench/tools/livestock/registry-livestock-followups.ts`.

## What was verified

- Private artifact keys are stripped and an artifact differing from its
  stripped form is rejected; supplied seeds are substring-scanned in three
  encodings.
- Sealed result records and season manifests are recomputed on read; edited
  scored fields fail.
- `verifyRunArchive` rebuilds the tree and compares canonical hashes; bundle
  import verifies every entry against the embedded manifest.
- Elevator settlement ticket ids are state-derived and a replay is refused
  before pricing; cash is reconciled to the ticket.
- `HERD_MOVEMENT_CAP` bounds retained rows - but the preserving append can
  produce one row over the invariant cap, and ids recycle after rollover.

## What was not verified

- No run was executed, so no observed state change, rejection code or score
  effect is claimed from runtime; the stage documents derive them from source.
- The 257-row case was derived by reading the slice arithmetic, not by running
  `appendHerdMovement`.

## Prior run

The older contents of this target were replaced by this fresh audit. No prior
claim was carried over without re-checking it against current source.
