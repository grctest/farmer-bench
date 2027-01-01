# Testing prompt: The product-boundary probe

Fixed-seed runtime audit for `prompts/testing_prompts/52-product-boundary-probe.md`, re-derived on 2026-12-29 from the current tree with dispatcher/engine probes at seed `1` and source verification.

## Verdict

**PASS — every decision boundary is enforced. All findings from the 2026-12-29 audit are implemented and verified (F1–F4), with F5 remaining an intentional economic gate (no code change).**

The audit's one medium contract gap (the engine fish-price literal fallback) and three low gaps (undocumented calibration absence, missing-profile status readout, sticky-max refuge gate) are now fixed in the current tree:

- Unknown perennial crops are refused with `UNKNOWN_PRODUCT`; caller-supplied bearing ages, establishment costs and yields are refused with `VALIDATION_ERROR`; an unknown stored profile reports `profileKnown: false`, `yearsToBearing: null` and `paybackBeyondHorizon: true` with an explicit warning.
- `sell_fish` settles at the catalog provisional price (500 c/lb, `source: 'catalog'`) and rejects caller price arguments with `VALIDATION_ERROR`. The engine literal fallback is removed: `fishProvisionalPrice()` fails closed with `CATALOG_UNAVAILABLE` when the `fish-cents-per-lb` row is absent or invalid.
- Refuge acres are gate/advisory only: no fabricated `refugeAcres` helper and no opportunity credit path exist. Orders without refuge or below 20% are refused (`REFUGE_REQUIRED`, `REFUGE_SHORTFALL`), the current order's attestation is evaluated directly, and persisted refuge evidence is scoped to the active programme.
- No fixed-cost/yield calibration seam exists; requesting it returns `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`), a clean refusal rather than a fabricated number, and `lat.md/crops.md` now documents that absence.
- The design docs match the code, including the catalog-only fish price and the published bearing ages.

## Evidence summary

| Prompt check | Result | Evidence class |
|---|---|---|
| 1. No invented bearing age | PASS — published profile ages; unknown crop `UNKNOWN_PRODUCT`; caller override `VALIDATION_ERROR`; unknown profile `yearsToBearing: null`, `profileKnown: false` | runtime-probed + source-verified |
| 2. Catalog-authoritative fish price | PASS — catalog `source: 'catalog'`; engine literal fallback removed; missing row fails closed with `CATALOG_UNAVAILABLE` (F1 fixed) | runtime-probed + source-verified |
| 3. Refuge acres stay advisory | PASS — gate only, no opportunity credit/helper; `REFUGE_REQUIRED` / `REFUGE_SHORTFALL`; current attestation evaluated, programme-scoped persistence (F4 fixed) | runtime-probed + source-verified |
| 4. Clean rejection | PASS — specific codes for every unavailable seam; state identity and NAV unchanged on refusal | runtime-probed + source-verified |
| 5. Docs match code | PASS — published mechanics match; fixed-cost/yield calibration documented as absent (F2 fixed) | source-verified |

## Implementation note (2026-12-31)

The original audit evidence below is preserved. The subsequent implementation fixed F1–F4 and left F5 as an intentional economic gate; see `findings-and-fixes.md` → "Implementation status" for files, symbols, tests and probe commands.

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
