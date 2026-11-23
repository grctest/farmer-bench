# Stage 2 — Input parse

## Question

Are supplied NAV and finalHash parsed as claims to verify, or as authorities?

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines:11` says supplied evidence is parsed by `parseBaselineGateInput` and independently recomputed by `evaluateRecomputedBaselineReleaseGate` "before it can pass." `lat.md/error-model.md#Validation boundaries:27-31` requires validation at boundaries so a malformed payload becomes an explicit rejection, never partial state. `lat.md/error-model.md#Tool result codes:13-19` requires typed, closed vocabularies.

## What works

- `src/farmbench/validity/baselines.ts#parseBaselineGateInput:106-162` fails closed on the shape: it rejects `null`/arrays/non-objects (110–112), requires a `baselines` array (114–116) and a `survivalistNavBySeed` object (117–125), and validates each entry's `driverId` (only `null`/`cash_out`, 138–140), non-empty string `seed` (140–142), finite numeric `navCents` (142–144), string `finalHash` (144), and string `outcome` (145). Heuristic NAVs must be finite numbers (152–160).
- The parser does not coerce or default a missing hash/NAV, so a malformed file cannot silently become a passing gate. Both the in-process probe and the CLI route parse through this single function (`scripts/validity-gates.ts:264-266`).
- Parsed values are carried in a typed `OperatorBaseline` (`baselines.ts:8-15`) and never written to farm state — consistent with `lat.md/validity-evidence.md` ("nothing here mutates farm state").

## What is broken or missing for an AI agent

- **Parsing validates shape, not provenance.** Nothing in the parsed object records where the number came from (rerun artifact id, run directory, catalog hash, engine version, or days). The `--seed 1` probe showed a completely hand-authored file is accepted by the CLI and then recomputed — acceptable for the operator rows, but the parser gives the heuristic row (`survivalistNavBySeed`) no provenance requirement at all.
- **`days` and ruleset are absent from the input schema.** The strict gate always recomputes with a hard-coded `days = 365` (`baselines.ts:211`) and default options. A baseline legitimately produced with `--years 2`, custom difficulty, or `executionPath: 'direct'` cannot be represented, so honest evidence fails as a mismatch while dishonest evidence simply claims the default config.
- **`outcome` is parsed but never compared** (verified in Stage 5 / finding F5). A parsed `outcome: 'bankrupt'` on a completed run is still accepted.
- **The committed reference artifact is not parseable by this parser.** Feeding `docs/reference/scripted-year-baseline.json` to `parseBaselineGateInput` threw `baseline evidence must contain a baselines array` in the probe: the artifact uses `attempts` with `terminalNavCents`, not `baselines` with `navCents`, and has no `survivalistNavBySeed`.

## Fix

1. Add optional-but-required-for-trust provenance fields to `OperatorBaseline` (`sourceRunDir`, `catalogHash`, `engineVersion`, `days`, `ruleset`) and reject parsed rows that lack them unless an explicit `--allow-unattributed` flag is used.
2. Parse `days`/`ruleset` into the gate input and pass them to `runLifecycleDriver` instead of the hard-coded 365.
3. Compare `outcome` alongside NAV/hash in the strict gate and include it in the mismatch string.
4. Add a producer that maps `computeReferenceAttempts()` output into this schema (Stage 8 / F4) so the committed artifact can actually be verified by the gate.

## Evidence citations

`src/farmbench/validity/baselines.ts#parseBaselineGateInput:106-162`, `#OperatorBaseline:8-15`, `#evaluateRecomputedBaselineReleaseGate:211`; `scripts/validity-gates.ts:262-276`; `lat.md/validity-evidence.md#Baselines:11`; `lat.md/error-model.md#Validation boundaries:27-31`; `docs/reference/scripted-year-baseline.json:1-46`; `--seed 1` probe fields `referenceArtifactParsesAsBaselineGateInput: false`, `referenceArtifactParseError`.
