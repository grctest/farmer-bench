# Stage 3 - Evidence assembly

## How the V1 section is produced (source-verified)

- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (evidence.ts:120-133)
  emits `v1` only when both `committedSeedSetHash` and `models` are supplied.
- `collectAutomatedValidityEvidence` (evidence.ts:458-506) does **not** fill V1;
  it is externally supplied through `--base`.
- `src/farmbench/season/manager.ts#commitEffectiveSeedSet` (manager.ts:493-532)
  produces the effective-seed fingerprint, and `src/farmbench/season/cli.ts:203`
  calls it; the CLI prints it as `effectiveSeedCommitment` (cli.ts:339).
- `src/farmbench/engine/season-seed.ts#commitSeasonSeed` (season-seed.ts:17-22)
  produces the other commitment, printed as `seedCommitment` (cli.ts:336).

## Is each fairness knob backed by pinned evidence?

Only in the submitted evidence object. The season CLI publishes the two
commitments but no `FairnessModelEvidence` rows and no start-state/prompt/
tools/settings hashes, so an operator (or an evidence-building script) must
assemble them by hand. No committed script does that: the release's
`dist/validity-evidence-input.json` has no producer (see the publication-gate
audit).

## Assessment

Evidence assembly for fairness is manual and unautomated. The typed record is
good; the collector that would make it evidence is absent.
