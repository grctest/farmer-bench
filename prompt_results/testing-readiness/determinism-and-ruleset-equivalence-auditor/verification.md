# Verification log — determinism auditor

All entries produced in this re-audit against the current tree.

| Check | Method | Result | Evidence |
|---|---|---|---|
| `stateHash` vs `canonicalHash` (seed 1) | `bun -e` runtime probe | equal, `09ca647bb41fbcf6…` | runtime-probed |
| Hash changes after `endPhase` | runtime probe | `09ca…` → `b136…`; old state stable | runtime-probed |
| Nested `undefined` | runtime probe | `canonicalStringify` throws `TypeError` | runtime-probed |
| `isKnownToolCode('WINDOW_OVERLAP')` | runtime probe | false (cross-audit) | runtime-probed |
| `runTick` `expected` optional | source read | guard conditional | source-verified |
| `evaluateArchives` no-verifier default | source read | returns `true` | source-verified |
| Nightly harness process model | source read | two runs, one process | source-verified |
| Metamorphic relations | source read | no hash/callId/ruleset | source-verified |
| Seed commitment fail-closed | source read | `gates.ts:301–303` | source-verified |
| Reference artifact | checked-in JSON | seeds 1–3 unprofitable, hashes current | committed-artifact |

Provider-free; no workspace file outside the eight assigned folders modified.
