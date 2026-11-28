# Verification log — no-op control

All entries produced in this re-audit against the current tree.

| Check | Method | Result | Evidence |
|---|---|---|---|
| 1,460-tick golden | source read + checked-in manifest | 4 shards × 365 hashes | committed-artifact |
| `endPhase` validate default | source read | `validateAlways \|\| phase==='night'` | source-verified |
| `CANONICAL_SYSTEM_ORDER` / exact-set guard | source read | present in `runTick` | source-verified |
| `assetDebtHaircutPct` callers | grep of `src/` | none in `scoring.ts` | source-verified |
| Deferred-accrual gate | source read | `rulesetId === 'realism_v1'` | source-verified |
| Reference seeds profitable flags | checked-in JSON | 1–3 all false | committed-artifact |
| `PUBLISHED_PROFITABILITY_FLOOR_CENTS` | source read | sign-consistency only | source-verified |
| `readSnapshotStates` order | source read | `ORDER BY id` ascending | source-verified |

Provider-free; no workspace file outside the eight assigned folders was modified.
