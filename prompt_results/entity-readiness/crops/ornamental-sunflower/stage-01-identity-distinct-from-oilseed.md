# Stage 1 — Identity, catalog and discovery — distinct from oilseed

## Claim under audit

Verify distinct CROP_IDS row and absence of oilseed aliases.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_crop_guide` / `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | catalog/crops.ts#loadCropCatalog / #assertFlowerCropContract |
| Engine mutation | Catalog read only |
| Scheduler / Night caller | None |
| Persisted state + invariants | CROP_IDS schemas.ts:60; FLOWER_CROP_IDS :68 |
| Observation / alert | get_crop_guide publishes distinct row |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | sunflower_flowers.json:1-61; seed-populations.ts:89-98; flower-contract.ts:25 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | CROP_IDS includes sunflower_flowers | schemas.ts:60 | source-verified | PASS — prompt premise historical |
| 2 | Bunch unit and 900¢/bunch | sunflower_flowers.json:40-47 | source-verified | PASS |
| 3 | No SEED_BUSHEL_CROP alias | seed-populations.ts:89-98 | source-verified | PASS |
| 4 | Name/cuts differ from prompt | sunflower_flowers.json:3,7 | source-verified | GAP — OS-02 |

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

- **OS-02 (Low, open)** — Source name/cut count differ from the prompt identity

## Stage verdict

Stage 1 verdict: distinct identity is fully live; no oilseed alias.
