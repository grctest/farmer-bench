# 03 — Artifact read: is the committed artifact parsed and validated?

## Source trace (`source-verified`)

- `readReferenceArtifact` (`scripts/reference-year-common.ts:153`) reads `REFERENCE_OUTPUT` and passes the parsed JSON to `parseReferenceArtifact` (`scripts/reference-year-common.ts:115`).
- `parseReferenceArtifact` validates against the TypeBox `ReferenceArtifactSchema` (`scripts/reference-year-common.ts:94`): required `kind`, `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `years`, `seeds`, `attempts`, `scenarioSeed`; each attempt requires `seed`, `outcome`, integer NAVs/profit, boolean `profitable`, non-negative integer `harvestedCropLots` and non-empty `finalHash`.
- It rejects duplicate `seeds`, duplicate attempt seeds, and — when present — an `artifactHash` that does not equal `canonicalHash(content)`.
- `additionalProperties: true` is allowed on both schemas, so unknown/unverified fields pass through.

## Runtime probe (`probes/probe-orientation.seed1.ts`)

Three malformed variants were fed to `parseReferenceArtifact`:

| Variant | Rejected | Error |
|---|---|---|
| duplicate seeds (`1,1,3`) | yes | `reference-year artifact has duplicate seeds` |
| wrong `artifactHash` | yes | `reference-year artifact seal does not match its content` |
| attempt missing `finalHash` | yes | `Invalid reference-year artifact: /attempts/0 must have required property 'finalHash'` |

The real committed artifact parses cleanly and exposes all attempt fields.

## What works

- Parsing is real, not `JSON.parse` trust: shape, duplicates and a present seal are enforced. A malformed artifact throws rather than silently returning `undefined`.
- `readReferenceArtifact` is a live helper: `scripts/check-reference-year.ts:116` calls it on every check.

## What is weak

- The committed artifact has **no seal**, and the parser deliberately accepts that (it documents the committed file predates the seal). So an edit to the committed JSON would pass `readReferenceArtifact` unless it broke shape/duplicates; the only defence is the driver recomputation in `check-reference-year.ts`. **F4**.
- The parser does not check per-attempt arithmetic (`terminal - opening === profit`) or `profitable === profit > 0`; those live in `referencePolicyEvidenceFromArtifact` (`src/farmbench/validity/reference-artifact.ts:89-91`), which is a separate V5 path. The drift script still compares recorded numbers to fresh ones, so arithmetic drift is caught indirectly.
- The stale `ruleset: "standard"` is accepted with no warning, and `ruleset`/`difficulty` are not compared by the drift check. **F4**.

