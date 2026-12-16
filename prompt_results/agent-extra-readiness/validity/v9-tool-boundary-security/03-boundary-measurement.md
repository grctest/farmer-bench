# Stage 3 - Boundary measurement

## Does `measureToolBoundary` compare declared against exposed and detect an undeclared tool?

**Yes (source-verified).**

```ts
const undeclared = [...exposed].filter((name) => !declared.has(name)).sort();
const missing = [...declared].filter((name) => !exposed.has(name)).sort();
return { declaredToolsOnly: undeclared.length === 0 && missing.length === 0,
         undeclared, missing };
```

(capabilities.ts:287-295). A tool that is exposed but absent from the declared
allowlist makes `declaredToolsOnly` false and appears in `undeclared`.

## Live callers

- `capabilityEnforcementReport` (capabilities.ts:346-352).
- `measureLiveToolBoundary` (capabilities.ts:303-314), which packages the two
  lists with the measurement - exported on the validity barrel.
- `aggregatePreflightChecks` indirectly through the report.

## Used in both evidence collection and the production verifier?

Yes: `collectAutomatedValidityEvidence` (evidence.ts:488-504) and
`createProductionVerifiers` (production-verifiers.ts:96-103) both build the
report from the live lists, and `evaluateSecurity` (gates.ts:1005-1028) requires
the submitted and recomputed reports to be clean.

## Edge case

`missing` (declared but not exposed) also fails the boundary. That is stricter
than "no undeclared tool" and means a registered tool omitted from the schema
export blocks V9 rather than being silently unavailable.
