# Findings and fixes

No Critical or High findings. The bearing-age and refuge seams are honest; the fish price fallback is the material gap.

## F-52-1 - Medium - Fish price keeps an engine fallback for a catalog-governed constant

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` (`:80-107`), `#FISH_CENTS_PER_LB` (`:64`).
- Why: `lat.md/marketing-channels.md:151` says the catalog is the single runtime authority, and the row exists at `src/farmbench/catalog/provisional.ts:829`. Yet if the row is missing or invalid, the function returns the hard-coded 500 c/lb instead of refusing. A convenient number silently survives the removal of its authority, which is the exact failure the product-boundary probe looks for.
- Exact fix: delete the `FISH_CENTS_PER_LB` fallback branch; when the `fish-cents-per-lb` row is absent or invalid, return a typed unavailable result (for example `{ code: 'CATALOG_UNAVAILABLE', constantId }`) and have `sell_fish`/harvest map it to a specific tool code. Keep the constant only as a test fixture if needed, not as a runtime default. Update `marketing-channels.md:151` in the same change.
- Positive regression scenario: remove the catalog row in a test; `fishProvisionalPrice()` refuses with `CATALOG_UNAVAILABLE` and no cash moves.
- Negative regression scenario: with the row present, price is 500 and `source === 'catalog'`; sale proceeds are unchanged.
- Correction (enhancement pass): the fallback is real, but the "docs say the catalog is the single runtime authority" premise is wrong. `lat.md/marketing-channels.md:149` says "The fish price has one catalog-backed authority in a normal run, with the engine fallback used only when no valid provisional row resolves", and `:151` explicitly describes returning `FISH_CENTS_PER_LB` (500 c/lb) tagged `source: 'provisional'`. This is a probe-requirement violation (no fallback for a catalog-governed price), not a doc/code mismatch. Fix is valid as written but must also rewrite that documented paragraph, and the comment at `animal-enterprises.ts:66-70` ("used only until the catalog entry lands") is now stale because the row has landed (`catalog/provisional.ts:829`).
- Re-verified: `src/farmbench/engine/animal-enterprises.ts:86-106` (source-verified); catalog row `src/farmbench/catalog/provisional.ts:829`; doc `lat.md/marketing-channels.md:149-151`.

## F-52-2 - Low - No fixed-cost calibration seam and no explicit refusal

- Evidence class: source-verified (absence).
- File/symbol: `src/farmbench/engine/` (no `fixedCost` symbol).
- Why: the probe asks for a fixed-cost calibration; nothing exists. No invented number is returned (good), but there is no named tool or `NOT_IMPLEMENTED` response to make the absence legible. `tool-codes.ts` already publishes `NOT_IMPLEMENTED` (`:351`) and `UNSUPPORTED` (`:474`).
- Exact fix: document the seam as a product decision in a surviving design doc and, if a read tool is the intended interface, return `{ code: 'NOT_IMPLEMENTED', data: { seam: 'fixed-cost-calibration' } }`.
- Positive regression scenario: request returns `NOT_IMPLEMENTED`, not a number.
- Negative regression scenario: unrelated cost tools keep their current outputs.
- Re-verified: no `fixedCost|fixed_cost|FIXED_COST` match under `src/farmbench` (grep, source-verified); `NOT_IMPLEMENTED` at `src/farmbench/tools/tool-codes.ts:351`, `UNSUPPORTED` at `:474`. Fix is valid as written.

## F-52-3 - Medium - Prompt cites two design docs that do not exist

- Evidence class: source-verified.
- File/symbol: `lat.md/v6-remediation.md#Product-decision boundaries`, `lat.md/agent-readiness.md#Final remediation pass`.
- Why: neither file is present in `lat.md/`. The surviving relevant docs are `lat.md/crops.md#Orchard and perennial husbandry`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/marketing-channels.md` and `lat.md/scoring.md#NAV and outcomes`.
- Exact fix: repoint the prompt/test spec to the surviving sections or restore the documents if they were removed by mistake.
- Positive regression scenario: every cited section resolves.
- Negative regression scenario: an invalid section still fails resolution.
- Re-verified: `lat.md/` contains neither `v6-remediation.md` nor `agent-readiness.md` (glob of `lat.md/*.md`, source-verified). Fix is valid as written; repointing is preferable to restoring unless the prompt is meant to be frozen.

## New findings (enhancement pass)

None. All four probe seams were re-read (`perennial-blocks.ts:85-171,178-185,864,1354`; `animal-enterprises.ts:64,86-106`; `input-market.ts:1250-1330`; `specialty-contracts.ts:416-431`; `tool-codes.ts:351,474`) and no additional invented constant or silent-success path was found beyond F-52-1.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Enhancement pass summary

| ID | Severity | Disposition | Reason |
| --- | --- | --- | --- |
| F-52-1 | Medium | Corrected | Fallback confirmed at `animal-enterprises.ts:86-106`; the "docs say single authority" premise is wrong (`marketing-channels.md:149-151` documents it). |
| F-52-2 | Low | Confirmed | No fixed-cost symbol exists; `NOT_IMPLEMENTED`/`UNSUPPORTED` codes exist at `tool-codes.ts:351,474`. |
| F-52-3 | Medium | Confirmed | `lat.md/v6-remediation.md` and `lat.md/agent-readiness.md` are absent. |

Counts: confirmed 2, corrected 1, invalidated 0, new 0. All evidence is source-verified; runtime was not re-probed (seed 42, current ruleset, "standard diversified farm", 365-day horizon).
