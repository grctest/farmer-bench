# 03 Boundary measurement

## Scope

Does `measureToolBoundary` compare declared against exposed tools and detect an undeclared tool?

## The helper itself is correct (unit level)

`src/farmbench/validity/capabilities.ts#measureToolBoundary` sorts the symmetric difference of the two supplied name lists:

```
undeclared = exposed \ declared
missing    = declared \ exposed
declaredToolsOnly = undeclared.length === 0 && missing.length === 0
```

`probes/probe-03-boundary-measurement.seed1.ts` confirms it behaves as documented:

| Case | `declaredToolsOnly` | detail |
|---|---|---|
| declared = live, exposed = live + `shell_exec` | `false` | `undeclared: ["shell_exec"]` |
| declared = live + `ghost_tool`, exposed = live | `false` | `missing: ["ghost_tool"]` |
| clean lists | `true` | — |
| `capabilityEnforcementReport` with an undeclared exposed tool | `pass: false` | — |

## Weakness — both sides are the same derivation on every live call

Two live callers feed the real evidence and the production verifier:

1. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (line ~512):
   ```ts
   const declaredTools = providerVisibleTools().map((tool) => tool.name);
   const exposedTools = exportToolSchemas().map((schema) => schema.name);
   ```
2. `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (lines ~128–133):
   ```ts
   declaredTools: providerVisibleTools().map((tool) => tool.name),
   exposedTools: exportToolSchemas().map((schema) => schema.name),
   ```

`exportToolSchemas()` is built from `providerVisibleTools()` (`src/farmbench/tools/registry.ts`, `SCHEMA_CACHE = providerVisibleTools().map(...)`), so with no code change these two lists are identical by construction. Probe `probe-03` records `identicalLists: true` at seed 1 (534 == 534). That makes `declaredToolsOnly` a **constant true on the live path**, exactly the outcome `lat.md/validity-evidence.md#Capabilities and disclosure` says the helper was written to prevent ("a constant would let an undeclared tool ship").

The unit test `tests/unit/tools/tool-name-surface.test.ts` ("V9 boundary evidence is consistent") pins the tautology: it only asserts `measureLiveToolBoundary()` is clean, never injects an undeclared tool.

## Works

- The symmetric-difference logic is real, sorted, and deterministic.
- A naive future edit that adds a tool to the schema export without the registry would be caught — but no such path exists today because the export is a projection of the registry.

## Broken or missing for an AI agent

1. **No independent declared authority.** The measurement cannot detect an undeclared tool being exposed, because both sides come from the same function. The `undeclared`/`missing` fields are always `[]`.
2. **No negative test on the live path.** `tests/unit/tools/tool-name-surface.test.ts` asserts the tautology; nothing asserts that the live measurement would go red if a tool were added to the schema export or admitted outside the registry.
3. **Verifier adds no independence.** `createProductionVerifiers` re-runs the same `providerVisibleTools()`/`exportToolSchemas()` pair and hands it to `verifySecurity`; the V9 gate compares the evidence report to the verifier report, but both are produced by the same call in the same process.

## Fix

- Give V9 a genuinely independent declared list: a committed allowlist file (or the existing `docs/reference/tools.json` name set) that `measureToolBoundary` compares against the live `exportToolSchemas()`; fail closed if the manifest cannot be read.
- In `production-verifiers.ts#createProductionVerifiers`, make `verifySecurity` cross-check the dispatched tool set (`availableToolsForState` / the dispatcher admission authority) against the manifest as well as the schema export.
- Add a negative live test that monkey-patches or registers an extra tool and asserts V9 fails; do not pin `measureLiveToolBoundary()` as always `true`.

