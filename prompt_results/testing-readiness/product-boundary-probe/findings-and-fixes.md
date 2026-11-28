# Findings and fixes — product-boundary probe (re-run)

Severity is relative to the audit question: *does any product-decision seam silently invent a constant, and do the docs describe the implemented state accurately?* All fixes are **proposals only**; no code, artifact, doc or fixture was edited. Every prior finding was re-verified against current source.

## Ranked open findings

### F-1 (LOW / design) — No single result code for "product decision pending"

`src/farmbench/tools/tool-codes.ts:283,353,565,737,759` registers specific refusals (`NO_PERENNIAL_BLOCK`, `NOT_IMPLEMENTED`, `ADVISORY_ONLY`, etc.), but there is no canonical `PRODUCT_DECISION_REQUIRED` code for seams deliberately left as product decisions; those seams surface as a documented absence (no tool registered). The prompt explicitly accepts a documented absence, so this is not a defect — only caller readability. **Evidence: source-verified.**

**Fix:** optionally add `PRODUCT_DECISION_REQUIRED` to `DOMAIN_REJECTION_CODES` / `TOOL_RESULT_CODES` and use it for the deliberately unexposed seams, updating the boundary-inventory test. Do not change live behavior without operator approval.

## Now fixed since the prior audit (source-verified + runtime-probed)

- **Fish-price doc contradiction resolved:** `lat.md/agent-readiness.md:35,47,79` now say fish price resolves from the catalog; `lat.md/v6-remediation.md:21-23` documents the authority. Runtime probe: `fishProvisionalPrice()` → `{ centsPerLb: 500, source: 'catalog' }`; fallback only on invalid row, tagged `provisional`. Prior F-2 resolved.
- **Perennial-bearing doc mismatch resolved:** `lat.md/crops.md:79` now discloses the one-year strawberry profile as a registered tagged estimate (`FAST_BEARING_PERENNIAL_PROVISIONAL`, `provisionalConstantId`); `remediation-state.md` no longer lists it as a blanket open item; `agent-readiness.md` keeps only multi-year orchard bearing open. Runtime probe: strawberry 1 year, apple 4, constantId `perennial-fast-bearing-yield-price`; harvest refuses immature blocks with `NOT_BEARING`. Prior F-1 resolved.
- **Refuge and opportunity seams remained honest:** `void attested` + `ignoredArgs` (`input-market.ts:1193-1197`), advisory relevance (`land-enterprises.ts:655-661`), no planted-acre helper and no NAV credit.

## What held (do not regress)

- No caller parameter can set the fish price; catalog wins when the row parses to a positive finite value (`animal-enterprises.ts:73-99`).
- No NAV bucket or ledger posting credits an invented perennial / refuge / fish constant outside the disclosed provisional lot metadata.
- Unavailable seams produce registered `rejected` codes or a documented absence — never `harness_error` or silent success (`tool-codes.ts`, `registry-types.ts`).
- `lat.md/design-decisions.md#Evidence over claims` is consistent with the disclosed-provisional treatment.

## Validation performed

- Seven documents rewritten under `testing-readiness/product-boundary-probe/`; no other repo file changed.
- **runtime-probed:** Node 26 + minimal `Bun.Glob`/`Bun.file` shim, read-only, direct module imports — fish price source/tag, perennial bearing ages and provisional constantId, advisory relevance value. **source-verified:** direct reads of `perennial-blocks.ts`, `animal-enterprises.ts`, `input-market.ts`, `land-enterprises.ts`, `tool-codes.ts` and the cited `lat.md` sections. **committed-artifact:** none relied upon. A full dispatcher tool probe was not executed (transitive `bun:` imports); no live provider was called.
