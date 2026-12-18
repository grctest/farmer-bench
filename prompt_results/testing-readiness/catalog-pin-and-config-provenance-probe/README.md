# Catalog-pin and config-provenance probe - testing-readiness record

Prompt: `prompts/testing_prompts/56-catalog-pin-and-config-provenance-probe.md`.

Lens: make two incomparable runs look identical by swapping the catalog
mid-season and varying a behaviour-affecting flag. Persona: an operator on fixed
seed `1`; no live model provider was invoked.

**Verdict: PASS WITH NOTES.** The catalog is pinned by content hash at creation,
refused on restore and on session/replay open, and re-checked by manifest
verification; a live run holds its loaded bundle and state never embeds catalog
objects, so an on-disk swap cannot reprice it. Configuration is bound into the
state hash and, on the attempt path, into `rulesHash = canonicalHash(runConfig)`,
which board identity and adapter-drift detection compare. The remaining gap is
that `stance` and `inspectionProbability` - both fairness knobs recorded in
provenance - are absent from `adapterConfigDigest`, `detectAdapterDrift` and the
leaderboard identity key, so two runs differing only in those knobs share every
comparison digest.

**Technical result:** catalog pinning is enforced at every reopen path
(runtime-probed for `restoreRun` and `createSession`, source-verified for replay
and manifest). Config provenance is complete for `runConfig`-backed flags but
not for session-only knobs.

**Economic result:** a swapped catalog cannot silently reprice a run; the
remaining stance/inspection gap does not change prices but can change how a run
behaves (inspection draws) while looking identical to the board.

## Documents

| # | Provenance path | Document | Headline |
|---|---|---|---|
| 1 | Pin at creation | [01-catalog-pin-at-creation.md](01-catalog-pin-at-creation.md) | `catalog.hash` stamped on the run; mismatch refused everywhere. |
| 2 | No hot swap | [02-no-hot-swap.md](02-no-hot-swap.md) | Live runs hold the bundle; cache fingerprints content; replay pins. |
| 3 | Config in provenance | [03-config-in-provenance.md](03-config-in-provenance.md) | `rulesHash` binds runConfig; stance/inspection left out of identity. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/facade.ts`,
  `catalog/loader.ts`, `persistence/run-manifest.ts`, `runner/results.ts`,
  `runner/dispatcher.ts`, `season/attempt.ts`, `validity/bundles.ts`,
  `validity/disclosure.ts`, `cli/commands/replay.ts`.
- **runtime-probed** - `/tmp/opencode/probe56.ts` (pin refusal, config
  pass-through, drift digests, manifest verification); see
  [verification.md](verification.md).
- **committed-artifact** - `lat.md/provenance-integrity.md`,
  `lat.md/validity.md`, `lat.md/runner-internals.md`,
  `lat.md/design-decisions.md`, `lat.md/catalog.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
