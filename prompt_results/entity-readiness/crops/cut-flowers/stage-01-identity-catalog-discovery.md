# Stage 1 — Identity, catalog and discovery

## Claim under audit

Verify CROP_IDS, flower contract, seed/plug row and catalog magnitudes.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_crop_guide` / `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | catalog/crops.ts#loadCropCatalog / #assertFlowerCropContract:140 |
| Engine mutation | Catalog read only |
| Scheduler / Night caller | None |
| Persisted state + invariants | Catalog row; FLOWER_CROP_IDS schemas.ts:68 |
| Observation / alert | get_crop_guide publishes name/windows |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | schemas.ts:59,68; cut_flowers.json:1-62; flower-contract.ts:25-26; seed-populations.ts:168 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | CROP_IDS includes cut_flowers | schemas.ts:59 | source-verified | PASS — prompt premise historical |
| 2 | bunch unit and 650¢/bunch | cut_flowers.json:41-48; flower-contract.ts:25 | source-verified | PASS |
| 3 | 45,000 seeds/ac, 0.82 stand | cut_flowers.json:33-34; seed-populations.ts:168 | source-verified | PASS |
| 4 | Name differs from prompt | cut_flowers.json:3 | source-verified | GAP — CF-02 |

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

- **CF-02 (Medium, open)** — Prompt identity and published magnitudes are stale

## Stage verdict

Stage 1 verdict: crop is fully live; prompt identity is stale (CF-02).
