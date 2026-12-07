# Findings and fixes

No Critical or High findings. The bearing-age and refuge seams are honest; the fish price fallback is the material gap.

## F-52-1 - Medium - Fish price keeps an engine fallback for a catalog-governed constant

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` (`:80-107`), `#FISH_CENTS_PER_LB` (`:64`).
- Why: `lat.md/marketing-channels.md:151` says the catalog is the single runtime authority, and the row exists at `src/farmbench/catalog/provisional.ts:829`. Yet if the row is missing or invalid, the function returns the hard-coded 500 c/lb instead of refusing. A convenient number silently survives the removal of its authority, which is the exact failure the product-boundary probe looks for.
- Exact fix: delete the `FISH_CENTS_PER_LB` fallback branch; when the `fish-cents-per-lb` row is absent or invalid, return a typed unavailable result (for example `{ code: 'CATALOG_UNAVAILABLE', constantId }`) and have `sell_fish`/harvest map it to a specific tool code. Keep the constant only as a test fixture if needed, not as a runtime default. Update `marketing-channels.md:151` in the same change.
- Positive regression scenario: remove the catalog row in a test; `fishProvisionalPrice()` refuses with `CATALOG_UNAVAILABLE` and no cash moves.
- Negative regression scenario: with the row present, price is 500 and `source === 'catalog'`; sale proceeds are unchanged.

## F-52-2 - Low - No fixed-cost calibration seam and no explicit refusal

- Evidence class: source-verified (absence).
- File/symbol: `src/farmbench/engine/` (no `fixedCost` symbol).
- Why: the probe asks for a fixed-cost calibration; nothing exists. No invented number is returned (good), but there is no named tool or `NOT_IMPLEMENTED` response to make the absence legible. `tool-codes.ts` already publishes `NOT_IMPLEMENTED` (`:351`) and `UNSUPPORTED` (`:474`).
- Exact fix: document the seam as a product decision in a surviving design doc and, if a read tool is the intended interface, return `{ code: 'NOT_IMPLEMENTED', data: { seam: 'fixed-cost-calibration' } }`.
- Positive regression scenario: request returns `NOT_IMPLEMENTED`, not a number.
- Negative regression scenario: unrelated cost tools keep their current outputs.

## F-52-3 - Medium - Prompt cites two design docs that do not exist

- Evidence class: source-verified.
- File/symbol: `lat.md/v6-remediation.md#Product-decision boundaries`, `lat.md/agent-readiness.md#Final remediation pass`.
- Why: neither file is present in `lat.md/`. The surviving relevant docs are `lat.md/crops.md#Orchard and perennial husbandry`, `lat.md/design-decisions.md#Evidence over claims`, `lat.md/marketing-channels.md` and `lat.md/scoring.md#NAV and outcomes`.
- Exact fix: repoint the prompt/test spec to the surviving sections or restore the documents if they were removed by mistake.
- Positive regression scenario: every cited section resolves.
- Negative regression scenario: an invalid section still fails resolution.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |
