# Canonical replay farmer - agentic readiness audit (re-run)

Fresh audit of the current source for one narrow lens: **canonical hashes, sealed manifests and
replay frames stay bit-identical**. Prompt:
`prompts/extra-prompts/integrity/10-canonical-replay-farmer.md`. Output:
`prompt_results/agent-extra-readiness/integrity/canonical-replay-farmer/`.
Source-only audit: no dispatcher probe or season was run (runtime not re-probed).

## Verdict

**Pass on the sealed artifacts; gaps are in replay diagnostics and reproducibility.** One
canonical serialization feeds state hashing, `stateHash` delegates to it, replay frames are
deterministic and hash-verified on read, and `verifyRunManifest` checks domain validity before
the hash. Findings are Low/Medium display, duplication, test-isolation and byte-reproducibility
gaps. See `findings-and-fixes.md` (0 Critical, 0 High, 1 Medium, 5 Low).

## Technical result

- `src/farmbench/core/canonical.ts#canonicalHash` is the single serialization source
  (`canonical.ts:56-64`), using `canonicalStringify` and a versioned domain prefix.
- `src/farmbench/engine/facade.ts#stateHash` is `return canonicalHash(state)` - no divergent
  path (`facade.ts:447-449`).
- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` has one live caller
  (`src/farmbench/cli/commands/timeline.ts:83`) and sorts deterministically by tick, seq, id
  (`replay-cursor.ts:319-343`).
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` runs `assertStateInvariants`
  before comparing the hash, catalog hash and provenance (`run-manifest.ts:77-118`).
- Snapshot reads recompute and check the canonical digest and invariants
  (`src/farmbench/persistence/snapshot-storage.ts:321-350`).

## Economic result

No settlement or profitability rule is changed by this lens; no season was re-run.

## Evidence and method

- Evidence classes: source-verified (file:line), committed-artifact (tests).
- No dispatcher probe was authorized. Fixed setup if run later: seed 1, current ruleset,
  standard opening, run the same scripted season twice and compare state hashes, replay frames
  and manifest fields.
- Design docs read: `lat.md/provenance-integrity.md`, `lat.md/runner-internals.md`,
  `lat.md/persistence.md`, `lat.md/validity.md`, plus root `README.md`.

## Document index

| Stage | Doc |
|---|---|
| 1 Orientation, 2 Canonical hash | [stage-01-02-orientation-and-canonical-hash.md](stage-01-02-orientation-and-canonical-hash.md) |
| 3 Facade hash, 4 Replay timeline | [stage-03-04-facade-hash-and-replay.md](stage-03-04-facade-hash-and-replay.md) |
| 5 Manifest sealing, 6 Re-run probe | [stage-05-06-manifest-and-rerun.md](stage-05-06-manifest-and-rerun.md) |
| 7 Domain-validity gap, 8 Evidence | [stage-07-08-domain-validity-and-evidence.md](stage-07-08-domain-validity-and-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |
