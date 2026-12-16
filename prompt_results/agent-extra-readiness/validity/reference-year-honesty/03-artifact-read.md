# Stage 3 - Artifact read

## Trace of `readReferenceArtifact`

`scripts/reference-year-common.ts:62-68`:

```ts
export function readReferenceArtifact(): Record<string, unknown> {
  return JSON.parse(readFileSync(REFERENCE_OUTPUT, 'utf8')) as Record<string, unknown>;
}
```

## Is it parsed and validated rather than trusted?

**Partially.** It is parsed, and the cast is audited (it narrows to a record).
Field validation happens ad hoc in the caller:

- `artifact['kind']` must be `reference-year-baseline` (check-reference-year.ts:142).
- `artifact['years']` compared numerically (145-150).
- `artifact['attempts']` must be an array of the right length (152-154); each
  attempt is matched by `seed` and its fields read as `unknown` then compared.
- `mechanicBands`, `mechanicScenarios`, `lensCounterfactuals` are shape-checked
  as arrays (262-337).

## Gaps

- No schema (TypeBox/Ajv) validates the artifact; a malformed row surfaces as a
  drift message rather than a validation error.
- `JSON.parse` failures throw an uncaught SyntaxError with no artifact label.
- An artifact with duplicate attempt rows for one seed is not rejected; `find`
  takes the first.
