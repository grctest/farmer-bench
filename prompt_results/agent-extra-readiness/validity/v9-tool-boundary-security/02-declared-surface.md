# Stage 2 - Declared surface

## The two real lists (source-verified)

- **Declared**: `providerVisibleTools()` in `src/farmbench/tools/registry.ts` -
  the provider-visible registry (gated placeholders hidden).
- **Exposed**: `exportToolSchemas()` in the same module - the provider-facing
  schema view.

`capabilityEnforcementReport` (capabilities.ts:323-372) receives them from:

- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`
  (production-verifiers.ts:96-103);
- `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (evidence.ts:488-504);
- `src/farmbench/validity/capabilities.ts#aggregatePreflightChecks`
  (capabilities.ts:244-247);
- `src/farmbench/validity/publish-gate.ts` indirectly through the production
  verifier.

No caller passes a hardcoded boolean: `declaredToolsOnly` is
`measured?.declaredToolsOnly ?? false` (capabilities.ts:346-353).

## Why both lists matter

`measureToolBoundary` computes sorted `undeclared` (exposed but not declared)
and `missing` (declared but not exposed) sets and returns
`declaredToolsOnly = undeclared.length === 0 && missing.length === 0`
(capabilities.ts:283-296). A constant `true` would let an undeclared tool ship,
so the measurement is the evidence.
