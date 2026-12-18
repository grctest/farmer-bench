# Stage 4 - Independent recompute

Question: are the numbers derived from the seed and artifact, not copied from an assertion - and is
`computeReferenceAttempts` the single source of recomputed reference numbers?

## What the code does

`scripts/reference-year-common.ts#computeReferenceAttempts` (lines 22-59):

- `years = await referenceYears()` -> `1` (lines 17-19);
- for each `seed` of `REFERENCE_SEEDS` (line 7) it calls
  `src/farmbench/runner/scripted.ts#runScriptedFarmYears(seed, years, 'dispatcher', undefined,
  { allFields: true })`;
- it copies `score.outcome`, `score.opening.total`, `score.terminal.total`, `score.profitCents`,
  `score.profitable`, `result.harvestedCropLots` and `result.finalHash` from the live result.

Live caller chain: `scripts/reference-year.ts` line 24 (generator) and
`scripts/check-reference-year.ts` line 118 (full check) -> `computeReferenceAttempts` ->
`runScriptedFarmYears` -> `src/farmbench/runner/scripted.ts#createScriptedFarmSession` ->
`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`.

## What works

- The recomputation is genuinely derived from the seed and the shipped driver. It never reads the
  committed artifact (the artifact does not influence the numbers; only `years` is read in partial
  mode - see below).
- The same dispatcher/tool path a model session uses is exercised (`runScriptedFarmYears` defaults
  to `'dispatcher'`; the reference passes it explicitly).
- `computeReferenceAttempts` is the single source for full-mode attempt comparison: both the
  generator and the full checker call it.

## What is broken or missing

### It is not the single source - there are four recomputation loops

1. `scripts/reference-year-common.ts#computeReferenceAttempts` (full check + generator).
2. `scripts/check-reference-year.ts#boundedReferenceAttempts` (lines 52-77) - a private copy of the
   same loop for `--seeds N`, building the same eight fields. A new field added to one and not the
   other would be compared in one mode and silently skipped in the other.
3. `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence` (lines 200-217) -
   a third loop with its own field mapping, hardcoded to `1` year (lines 201-207) regardless of the
   artifact's `years`.
4. `src/farmbench/runner/scenario-library.ts#lensSeedProfitable` (lines 856-864) replays the same
   scripted year just to decide the lens seed.

The source comment on `ScriptedRunResult` claims one shape, but four call sites decide independently
which fields matter.

### Partial mode compares the artifact's horizon with itself

`check-reference-year.ts` line 119 calls `boundedReferenceAttempts(seedLimit,
Number(artifact['years']))`, and line 145 then compares `artifact['years']` to `expected.years` -
which is that same value. In `--seeds` mode the years check is tautological, so an artifact claiming
`years: 5` would recompute five years and only fail later if the attempt hashes/lots differed. The
docs say partial flags change "only which results are compared" and that artifact contents and years
"stay untouched" (`scripts-and-tooling.md#Reference-year partial checks`); the code lets the
artifact choose the horizon it is verified at.

### The recompute is operator-only

`computeReferenceAttempts` lives in `scripts/`, not the tool registry. No agent tool exposes it or
the artifact; a model in a session cannot ask for a reference-year recompute. That is consistent
with release tooling, but it means "live caller" here is a CLI caller, not an agent tool.

## Findings opened in this stage

- `RYH-10` - four independent recomputation loops; partial `--seeds` mode's years check is
  self-referential (Low).
- `RYH-08` - the in-src partial attestation has no production caller (Medium; detailed in
  `08-evidence-and-settlement.md`).

## Fix sketch

Parameterise `computeReferenceAttempts({ seeds?, years?, lenses? })` and delete
`boundedReferenceAttempts`; have partial mode pass `referenceYears()` (never the artifact value)
and compare the artifact's declared years against it. Make `reference-sample.ts` take `years` from
the same function.
