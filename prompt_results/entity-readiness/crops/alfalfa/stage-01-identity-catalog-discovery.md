# Stage 1 — Identity, catalog and discovery

## Claim under audit

Verify catalog ID, display name, per-cut basis, null N fields and specialty membership.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_crop_guide` / `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | catalog/crops.ts#loadCropCatalog / #findCropDefinition |
| Engine mutation | Catalog read only |
| Scheduler / Night caller | None |
| Persisted state + invariants | Catalog row; CROP_IDS schemas.ts:57 |
| Observation / alert | get_crop_guide publishes window/stages |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | catalog/data/crops/alfalfa.json:1-85; catalog/schemas.ts:57; seed-populations.ts:69,106 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | CROP_IDS and row present | schemas.ts:57; alfalfa.json:1-85 | source-verified | PASS |
| 2 | per_cut 5/30 °C, 1,000 °C-days | alfalfa.json:4-9 | source-verified | PASS |
| 3 | N credit and N reference both null | alfalfa.json:44,84 | source-verified | PASS |
| 4 | harvest months [5,6,8,9] published | alfalfa.json:36-39 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 1 verdict: identity is fully resolvable; no gap.
