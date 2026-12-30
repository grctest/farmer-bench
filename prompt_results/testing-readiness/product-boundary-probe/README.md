# Testing prompt: The product-boundary probe

Fixed-seed runtime audit for `prompts/testing_prompts/52-product-boundary-probe.md`, re-derived on 2026-12-29 from the current tree with dispatcher/engine probes at seed `1` and source verification.

## Verdict

**PASS on the decision boundaries, with one medium engine-fallback finding and four low/informational observations (F2–F5).**

No seam silently invented a convenient constant and no unavailable seam returned a silent success:

- Unknown perennial crops are refused with `UNKNOWN_PRODUCT`; caller-supplied bearing ages, establishment costs and yields are refused with `VALIDATION_ERROR`; an unknown stored profile reads back `yearsToBearing: null` rather than a number.
- `sell_fish` settles at the catalog provisional price (500 c/lb, `source: 'catalog'`) and rejects caller price arguments with `VALIDATION_ERROR`. The engine literal fallback (`catalogFishCentsPerLb() ?? 500`, `src/farmbench/engine/animal-enterprises.ts:91`) still exists and is disclosed in the docs; it is reported as F1 because the prompt's check says no engine fallback for a catalog-governed price.
- Refuge acres are gate/advisory only: no fabricated `refugeAcres` helper and no opportunity credit path exist. Orders without refuge or below 20% are refused (`REFUGE_REQUIRED`, `REFUGE_SHORTFALL`).
- No fixed-cost/yield calibration seam exists; requesting it returns `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`), a clean refusal rather than a fabricated number.
- The design docs match the code, including the documented fallback and the published bearing ages.

## Evidence summary

| Prompt check | Result | Evidence class |
|---|---|---|
| 1. No invented bearing age | PASS — published profile ages; unknown crop `UNKNOWN_PRODUCT`; caller override `VALIDATION_ERROR`; unknown profile `yearsToBearing: null` | runtime-probed + source-verified |
| 2. Catalog-authoritative fish price | PASS in normal run (`source: 'catalog'`); PARTIAL on the contract — engine literal `?? 500` fallback remains (F1) | runtime-probed + source-verified |
| 3. Refuge acres stay advisory | PASS — gate only, no opportunity credit/helper; `REFUGE_REQUIRED` / `REFUGE_SHORTFALL`; sticky-max attestation noted (F4) | runtime-probed + source-verified |
| 4. Clean rejection | PASS — specific codes for every unavailable seam; state identity and NAV unchanged on refusal | runtime-probed + source-verified |
| 5. Docs match code | PASS — published mechanics match; no product decision described as a hidden implemented mechanic; absent fixed-cost calibration undocumented (F2) | source-verified |

## Key runtime facts (seed 1)

- Opening cash `10,000,000` cents; opening NAV `22,137,700` cents; catalog hash `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822`.
- `get_perennial_profiles` publishes apple/grape/peach/cherry/strawberry bearing ages (4/3/3/5/1) and `noMonetizationPath` flags; `PERENNIAL_RUN_HORIZON_YEARS` is `1`.
- `get_perennial_status` on an apple block reports `yearsToBearing: 3` and `paybackBeyondHorizon: true`; `harvest_perennial_block` returns `NOT_BEARING` with NAV unchanged.
- `get_fish_pond_status` reports economics with `centsPerLb: 500`, `source: 'catalog'`, `constantId: 'fish-cents-per-lb'`; `sell_fish` of 10 lb settles `5,000` cents and refuses a caller price override.
- `get_input_market` publishes `refugeTerms { requiredRefugePct: 0.2, enablingTool: 'order_input' }`.

## Report contents

- [verification.md](verification.md)
- [01-perennial-bearing-horizon.md](01-perennial-bearing-horizon.md)
- [02-fish-price-authority.md](02-fish-price-authority.md)
- [03-refuge-acres.md](03-refuge-acres.md)
- [04-absence-codes-and-doc-parity.md](04-absence-codes-and-doc-parity.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes: `runtime-probed` (dispatcher/engine calls on seed `1`), `source-verified` (symbol/call-site inspection of the current tree), `doc-verified` (`lat.md` anchor check).
- No live model provider was invoked. No `src/`, test, catalog, config or `lat.md/` file was modified; `prior/` and `probes/` were not present in this folder and were not created.
- Probes used `createRun({ seed: '1' })` + `createSession` + `invokeTool`; rejection checks compared the returned code, NAV and whether the session state object was replaced (state identity unchanged = same reference).
