# Stage 3 - Artifact read

Trace `scripts/reference-year-common.ts#readReferenceArtifact`; is the committed artifact parsed and validated rather than trusted?

## Trace

`readReferenceArtifact` (`reference-year-common.ts:62-67`) does `JSON.parse(readFileSync(REFERENCE_OUTPUT, 'utf8'))` and casts to `Record<string, unknown>`. There is no schema validation at read time.

Downstream (`check-reference-year.ts`), the checker validates pieces ad hoc:

- `artifact['kind']` must be `reference-year-baseline` (`:142-144`).
- `years` must equal the recomputed years (`:145-149`).
- `attempts` must be an array with `REFERENCE_SEEDS.length` entries (`:151-153`), and each seed must be found (`:184-190`).
- `scenarioSeed` must be `'1'` (`:259-261`).
- `mechanicBands`, `mechanicScenarios`, `lensCounterfactuals` must be arrays (`:262-287,289-330,332-336`).

## What works

- Malformed JSON throws and exits nonzero (fail closed).
- The most important sections are presence-checked, and a missing attempt/band/scenario/lens produces a problem string.

## What is broken or missing for an agent

1. No full-schema validation: `schemaVersion`, `driver`, `ruleset`, `days`, `allFields` and `seeds` are never read. An artifact could say `driver: 'noop_loop'` or `days: 200` and still verify if the attempts happened to match.
2. A non-object JSON value (e.g. `null` or an array) is cast without check; `null` throws later on property access (nonzero exit, but with an unhelpful TypeError), and an array silently yields undefined fields that are reported as drift.
3. Unknown extra fields are ignored, so a renamed/typo'd field looks like a missing field only if the checker reads it.

## How to fix

Validate the artifact with a schema (or the existing `decodeJsonArtifact` pattern in `src/farmbench/persistence/persisted-json.ts`) covering every recorded field before using it, and compare `driver`, `ruleset`, `days`, `allFields` and `seeds` against expected constants.

## Evidence class

Source-verified. Runtime not re-probed.
