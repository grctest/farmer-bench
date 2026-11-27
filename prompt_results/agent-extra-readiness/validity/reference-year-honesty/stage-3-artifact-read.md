# Stage 3 — Artifact read: is the committed artifact validated?

## Design intent

The prompt asks whether `scripts/reference-year-common.ts#readReferenceArtifact` parses and validates the committed artifact "rather than trusts it". `lat.md/provenance-integrity.md` and `lat.md/persistence-formats.md` set the expected bar: persisted payloads are parsed and validated before use, never trusted by shape.

## Live caller chain

`scripts/check-reference-year.ts:7` → `readReferenceArtifact()` (`scripts/reference-year-common.ts:62-67`) → `readFileSync(REFERENCE_OUTPUT, 'utf8')` → `JSON.parse(...) as Record<string, unknown>`. There is no schema check in `readReferenceArtifact`; the only validation is ad-hoc in `check-reference-year.ts:11-24,27-58` (kind, years, attempts array length, per-seed fields).

## Probe results

1. **Malformed JSON.** Artifact replaced with `{ this is not json`:
   ```
   SyntaxError: JSON Parse error: Expected '}'
     at check-reference-year.ts:7:18
   EXIT=1
   ```
   This is an uncaught parse crash, not a structured validation failure. Artifact restored (md5 `ac4a0e533101a923d7e08e5085d6aa57`).
2. **Tampered header fields.** `schemaVersion=99`, `driver='noop_loop'`, `ruleset='realism_v1'`, `days=1`, `allFields=false`, `seeds=['9','9','9']` while attempts stayed valid:
   ```
   Reference year verified (3 seeds, 1 fields).
   EXIT=0
   ```
   So the check can certify an artifact that claims a different schema, driver, ruleset, horizon and seed set.

## What works

- `JSON.parse` at least fails syntactically invalid JSON (by throwing), and `check-reference-year.ts` rejects a wrong `kind`, wrong `years`, a non-array/missing `attempts`, and a missing seed.

## What is broken or missing

- `readReferenceArtifact` is a cast, not a validator — exactly the "trusted as supplied" failure the prompt warns about.
- `schemaVersion`, `driver`, `ruleset`, `days`, `allFields` and `seeds` are never compared against the shipped driver configuration.
- `committed.find(...)` matches by first seed only; duplicate seed entries are not rejected.
- Boundary convention in `lat.md/error-model.md#Validation boundaries` (typed rejection, never partial state) is not followed here.

## How to fix

- Add a TypeBox/Ajv schema (or explicit guards) in `scripts/reference-year-common.ts#readReferenceArtifact` covering every header field, unique seed ids, and all seven numeric/boolean/hash fields; return a typed `ReferenceYearArtifact`.
- Resolve attempts with a `Map` keyed by seed and reject duplicates and extra seeds.
- Wrap the parse in a named `FarmBenchValidationError` so tamper yields a structured, actionable failure instead of a `SyntaxError` stack.
