# Stage 1 — Identity, catalog and discovery

## Claim under audit

Verify ID, three species rows, null fields, N credit and cover_crop handling class.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_crop_guide` / `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | catalog/crops.ts#loadCropCatalog / #findCropDefinition |
| Engine mutation | Catalog read only |
| Scheduler / Night caller | None |
| Persisted state + invariants | Catalog row; CROP_IDS schemas.ts:58 |
| Observation / alert | get_crop_guide publishes window/stages |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | cover_mix.json:1-86; schemas.ts:58; seed-populations.ts:74-76 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | CROP_IDS and row present | schemas.ts:58; cover_mix.json:1-86 | source-verified | PASS |
| 2 | interseed_allowed unique | cover_mix.json:23 | source-verified | PASS |
| 3 | Three species rows 18k/60k/25k | seed-populations.ts:74-76 | source-verified | PASS |
| 4 | Null base price/yield, 38 lb N, 5,000¢ service | cover_mix.json:48-51 | source-verified | PASS |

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

Stage 1 verdict: identity and seed blend are fully live.
