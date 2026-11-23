# Stage 4 — Hash check

## Question

Is the recomputed finalHash compared with the supplied finalHash, and is a mismatch detected and blocking?

## Intended contract (docs)

`lat.md/provenance-integrity.md#Canonical hashing:7-11` makes canonical JSON + SHA-256 the run identity; `lat.md/provenance-integrity.md#Manifest and result sealing:19-23` and `#Archive roots:25-29` extend that identity to artifacts and archives. `lat.md/validity-evidence.md#Baselines:11` requires recomputation before a baseline can pass.

## What works

- `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:222-229` compares `measured.finalHash !== baseline.finalHash` and appends an `evidence mismatch` failure string containing both supplied and recomputed hashes.
- The strict gate folds that failure into `pass: gate.pass && mismatches.length === 0` (234) and prepends mismatches to `failures` (235). The CLI then exits 1 when `baselineGate.pass` is false (`scripts/validity-gates.ts:308`).
- Probe evidence: supplying `finalHash: 'deadbeef-supplied-hash'` for the `cash_out:1` row produced `fabricatedHashGate.pass: false` with a failure naming the recomputed hash `37b18651…`.
- CLI evidence: `bun run validity:gates -- --collect --baseline baseline-fabricated-all.json` returned `baselineGate.pass: false` and two mismatch strings, including `null:1 evidence mismatch (supplied … hash=supplied-favorable-hash-no-rerun; recomputed … hash=9ff92b120…)`.
- Hash identity is genuinely seed-addressed: `lat.md/design-decisions#Determinism first:7-11` and the rerun probe (`rerunDeterministic: true`) confirm the compared value is reproducible, not a random nonce.

## What is broken or missing for an AI agent

- **The hash check covers only the two operator baselines.** A supplied hash for the heuristic run does not exist in the input schema at all — `survivalistNavBySeed` is a bare number map (`baselines.ts:94-99,152-160`). There is nothing to compare, so the persona's "favorable figures with no rerun artifact" survive on the heuristic side (Stage 6).
- **No agent-visible hash report before acting.** The dispatcher probe's observation has no `finalHash` or baseline hash view, and there is no tool returning the recomputed hash; the agent only sees the gate result if it reads CLI stdout.
- **Hash mismatch is reported but not persisted** by the CLI's `--out` artifact (Stage 8 / F6). A downstream consumer reading `evidence-out.json` sees only `v6/v7/v9`; it cannot tell that a hash mismatch occurred.
- **`outcome` is not part of the hash-triple comparison** (Stage 5 / F5): a lie about outcome is not caught even though the hash binds full state.

## Fix

1. Extend the heuristic input to `{ navCents, finalHash, seed }` records and verify both fields against a recomputed `runLifecycleDriver('survivalist', seed, days)`.
2. Emit the full `baselineGate` object (with both supplied and recomputed hashes) to the `--out` artifact, not just stdout.
3. Include `outcome` in the equality check at `baselines.ts:222-229`.
4. Add a read-only tool exposing last recomputed hash per committed seed for agent orientation.

## Evidence citations

`src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:222-235`, `#BaselineReleaseGate:94-99`; `scripts/validity-gates.ts:294-309`; `lat.md/provenance-integrity.md#Canonical hashing:7-11`, `#Manifest and result sealing:19-23`; `lat.md/design-decisions#Determinism first:7-11`; `--seed 1` probe fields `fabricatedHashGate`, `rerunDeterministic`; CLI probe `cli-fab-all.json`.
