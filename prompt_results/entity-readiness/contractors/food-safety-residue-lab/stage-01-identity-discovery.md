# Stage 1 - Identity, service ID and discovery

Verdict: **Functional.** The lab tools are registered once with schemas that admit the lot, test kind and sample id, and no caller can self-certify a result.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `run_residue_test` registered once | `tools/registry/food-safety-residue-lab.ts#runResidueTest:52-250`; registry spread in `registry.ts` | source-verified |
| `cancel_residue_test` and `clear_honey_residue` registered once | `:256-298`, `:305-357` | source-verified |
| Schema admits lotId, productId, testKind, sampleId | `inputSchema` `:61-74`, required `lotId` + `testKind` | source-verified |
| Test kinds are the two published screens | enum `['antibiotic-screen', 'foreign-matter']` (`:67-70`) | source-verified |
| Caller result keys are ignored and echoed | `FORBIDDEN_RESULT_ARGS` `:24-35`; `ignoredArgs` in the response | source-verified |
| Requirement, fee and fine are discoverable | `residueTestRequired` gates the call; response publishes `feeCents`, `fineCents`; description states the fee is rule-derived | source-verified |
| No shadow registration lets a caller self-certify | per-name grep = 1; no `passed`/`result` arg is read | source-verified |

## Trace

`TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `run_residue_test` -> `residueTestRequired` -> `matchingWithdrawalActive` -> `residueTestOutcome` -> persist -> fee.

## Notes

- The lab has no named identity or capacity; the tools are the service surface.
