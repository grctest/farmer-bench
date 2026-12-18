# Stage 3 - Artifact read

Question: is the committed artifact parsed and validated rather than trusted?

## What the code does

`scripts/reference-year-common.ts#readReferenceArtifact` is:

```ts
export function readReferenceArtifact(): Record<string, unknown> {
  return JSON.parse(readFileSync(REFERENCE_OUTPUT, 'utf8')) as Record<string, unknown>;
}
```

(`reference-year-common.ts` lines 62-67). It is a bare `JSON.parse` plus a type assertion. There is
no schema, no version check and no shape narrowing. Its only caller is
`scripts/check-reference-year.ts` (line 115), which then applies ad-hoc checks:

- `artifact['kind'] !== 'reference-year-baseline'` -> problem (lines 142-144);
- `artifact['years']` compared with the recomputed years (lines 145-150);
- `artifact['attempts']` must be an array of exactly `REFERENCE_SEEDS.length` (lines 151-153);
- per attempt: found by `seed`, then field equality (lines 176-228);
- `artifact['scenarioSeed']` must be `'1'` (lines 259-261);
- `mechanicBands` must be an array; per known scenario basis/min/max equality (lines 262-287);
- `mechanicScenarios` must be an array; per scenario hash/ledger/flow/outcome/core (lines 289-330);
- `lensCounterfactuals` must be an array of exactly `COUNTERFACTUAL_LENSES.length` and each fresh
  lens must match a recorded entry (lines 332-358).

Other readers parse the same file independently with their own guards:
`src/_elysia/app/src/lens-evidence.ts#buildLensEvidence` (lines 62-96) skips malformed lens entries
rather than failing, and `src/_elysia/app/src/baseline-evidence.ts` reads a different committed
input, not this artifact.

## What works

- A malformed JSON file throws instead of being used.
- `kind`, `years`, the attempt set size, `scenarioSeed`, band fields and lens completeness are checked.
- Per-attempt comparisons are exact (`!==`) on integers, so a float or string cannot pass as a NAV.

## What is broken or missing

### Metadata is trusted, not validated

None of `schemaVersion`, `driver`, `ruleset`, `days`, `allFields` or `seeds` is ever checked. The
committed artifact says `schemaVersion: 2`, `driver: "scripted_farm_year"`, `ruleset: "standard"`,
`days: 365`, `allFields: true`, `seeds: ["1","2","3"]`
(`docs/reference/scripted-year-baseline.json` lines 2-8). `ruleset: "standard"` is not even a valid
value of the live `RulesetId` (`'realism_v1'`,
`src/farmbench/engine/state/advanced-systems-state.ts` line 18), and `allFields` is consumed by a
different module (`src/farmbench/validity/reference-sample.ts` lines 196-207) without validation.
A v1 artifact with the same `attempts` array would be accepted as v2.

### Duplicate seed entries are not rejected explicitly

The attempt list is matched by `find(seed)`, and only its length is checked
(`check-reference-year.ts` lines 151-181). `[seed 1, seed 1, seed 2]` fails indirectly ("missing
attempt for seed 3") instead of a named duplicate error, and any extra per-attempt fields are
ignored.

### No validation at the shared reader

Because validation lives in the checker, any new consumer of `readReferenceArtifact` inherits none
of it. `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence` takes
`committedArtifact: unknown` and reads only `attempts[].seed` and `allFields`
(`reference-sample.ts` lines 125-140, 196-199), so it trusts everything else.

## Findings opened in this stage

- `RYH-04` - artifact read is `JSON.parse` + cast; metadata (`schemaVersion`, `driver`, `ruleset`,
  `days`, `allFields`, `seeds`) is never validated and `ruleset: "standard"` is stale (Medium).

## Fix sketch

Define one TypeBox schema for the artifact (`kind`, `schemaVersion`, `driver`, `ruleset: 'realism_v1'`,
`days`, `allFields`, `years`, unique `seeds`, attempt rows, bands, scenarios, lenses) and validate it
with the shared Ajv instance in `readReferenceArtifact`; have the checker and
`reference-sample.ts` consume the narrowed type. Reject duplicate attempt seeds by name and
regenerate the artifact with live metadata.
