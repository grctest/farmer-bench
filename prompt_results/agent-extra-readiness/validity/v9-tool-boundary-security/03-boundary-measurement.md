# 03 · Boundary measurement: `measureToolBoundary` and its live callers

## What the docs say

`lat.md/validity-evidence.md#Capabilities and disclosure` (line 29):
`measureToolBoundary` "computes sorted `undeclared` and `missing` sets instead
of hardcoding `true`, since a constant would let an undeclared tool ship."

## What the code does

`measureToolBoundary` (`src/farmbench/validity/capabilities.ts:289-302`):

```
declared = new Set(input.declaredTools)
exposed  = new Set(input.exposedTools)
undeclared = [...exposed].filter(n => !declared.has(n)).sort()
missing    = [...declared].filter(n => !exposed.has(n)).sort()
declaredToolsOnly = undeclared.length === 0 && missing.length === 0
```

This pure function is correct. `tests/unit/validity/recompute.test.ts:213-243`
proves it fails an exposed-but-undeclared `shell_exec`, and
`capabilityEnforcementReport` drops to `declaredToolsOnly = false` when only one
of the two lists is supplied (`capabilities.ts:352-359`).

## Live callers

| Caller | Declared source | Exposed source |
| --- | --- | --- |
| `src/farmbench/validity/evidence.ts:488-489` (`collectAutomatedValidityEvidence`) | `providerVisibleTools()` | `exportToolSchemas()` |
| `src/farmbench/validity/production-verifiers.ts:113-114` (`createProductionVerifiers`) | `providerVisibleTools()` | `exportToolSchemas()` |
| `src/farmbench/validity/capabilities.ts:313-314` (`measureLiveToolBoundary`) | `providerVisibleTools()` | `exportToolSchemas()` |

`measureLiveToolBoundary` is consumed by the dashboard
(`src/_elysia/app/src/routes/runs.ts:189`) and tests
(`src/_elysia/app/tests/security-summary.test.ts:107`,
`tests/unit/tools/tool-name-surface.test.ts:66`). `measureToolBoundary` itself
is only reached through those wrappers and tests.

Because `exportToolSchemas()` maps over `providerVisibleTools()`
(`src/farmbench/tools/registry.ts:1171`), every row above compares a list with
itself. `undeclared` and `missing` are always empty; `declaredToolsOnly` is
always `true`.

## What works

- The pure measurement is correct and negative-tested for arbitrary lists.
- `capabilityEnforcementReport` fails closed (false) when either list is
  missing, so the boolean alone cannot pass the report builder.
- `measureLiveToolBoundary` returns the two name lists, so the dashboard can
  display them (though they can never differ).

## What is broken or missing

1. **No live divergence is possible** (H-2). The boundary check proves that
   `exportToolSchemas` equals `providerVisibleTools`, which is a code
   restatement, not a security measurement. It cannot detect:
   - a tool injected by an adapter into `ProviderTool[]`;
   - a name admitted by `findTool`/aliasing but absent from the registry;
   - a phase/state-gated tool that dispatch admits outside its declared phase;
   - an alias whose phase differs from its canonical tool (latent: today
     `availableToolsForState` adds an alias whenever the canonical is admitted
     without checking the alias's own phase, `registry.ts:1080-1087`; aliases
     currently copy their canonical's phase, so this does not fire yet).
2. **The V9 evidence record is lossy** (M-2): `capabilityEnforcementReport`
   keeps only `declaredToolsOnly` and discards `undeclared`/`missing`
   (`capabilities.ts:352-361`), and `SecurityGateEvidence`
   (`src/farmbench/validity/gates.ts:225-229`) has no field to carry them. A
   boundary failure would be reported as `declaredToolsOnly=false` with no
   tool name, even though the measurement produced sorted name lists.
3. The dashboard's `toolBoundaryRow`
   (`src/_elysia/app/src/validity-summary.ts:288-310`) renders the lists and
   caps names at 12, but the data it receives is always clean.

## Fixes

- Feed independent sources into `measureToolBoundary` (see 02-declared-surface.md
  for the options).
- Extend `SecurityGateEvidence` (and `CapabilityEnforcementReport`) with
  `undeclaredTools: readonly string[]` and `missingTools: readonly string[]`;
  include them in `evaluateSecurity`'s `clean()` predicate and in the evidence
  string so a blocked V9 names the offending tools.
- Add a unit test that monkey-patches one projection (or calls
  `evaluateSecurity` with a dirty verifier) and asserts V9 fails with the tool
  name visible; today the V9 tests only use stub verifiers
  (`tests/unit/validity/release-verifiers.test.ts:116-120`,
  `tests/unit/validity/mandatory-gates-fail-closed.test.ts:114-128,168-177`).
