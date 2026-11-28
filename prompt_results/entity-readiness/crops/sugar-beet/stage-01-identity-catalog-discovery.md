# Stage 1 — Identity, catalog and discovery

## Claim under audit

Verify `loadCropCatalog`/`findCropDefinition`, CROP_IDS membership, published window/stages/forecast, root flag, contract gating and specialty terms.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_crop_guide` / `get_field_status` (observability.ts:1480, :441); no crop-id arg at sale |
| Registration + availability predicate | TOOL_REGISTRY tools/registry.ts:578; providerVisibleTools :736; exportToolSchemas :802; get_crop_guide/field_status published as read-only info tools |
| Handler | catalog/crops.ts#loadCropCatalog / #findCropDefinition; catalog loader.ts:120 ROOT_CROPS = {potato, sugar_beet} |
| Engine mutation | Catalog row loaded into `CropCatalog`; no mutation in the read tools |
| Scheduler / Night caller | None (discovery reads are phase-free) |
| Persisted state + invariants | Catalog `sugar_beet` row; invariants do not pin catalog text |
| Observation / alert | get_crop_guide/get_field_status expose window, stages and forecast |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | src/farmbench/catalog/{schemas.ts:43-61, data/crops/sugar_beet.json:1-104, crops.ts, seed-populations.ts:83,158}; engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | CROP_IDS contains sugar_beet | schemas.ts:56 | source-verified | PASS |
| 2 | 55,000 seeds/ac, 0.65 stand, 34 L/ha | sugar_beet.json:33-43; seed-populations.ts:83 | source-verified | PASS |
| 3 | 1,550 GDD, 4.4/30 °C, season basis | sugar_beet.json:4-10 | source-verified | PASS |
| 4 | root_crop flag and coop contract basis | sugar_beet.json:64-72; loader.ts:120 | source-verified | PASS |
| 5 | contract-gated membership live | timing-curves.ts:991-1016 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | single info-tool registry entries, provider-visible. |
| Reachable | PASS | discovery tools are phase-free and need no hidden state. |
| Executed | PASS | dispatcher + schema path exists (runner/dispatcher.ts:835). |
| Effective | PASS | catalog truth consumed by planning/stand creation. |
| Observable and recoverable | PASS | get_crop_guide/get_field_status publish the window. |
| Settled and durable | PASS | (n/a) — no cash effect at discovery. |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 1 verdict: catalog identity is fully resolvable from current source; no gap.
