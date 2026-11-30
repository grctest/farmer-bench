# Acquisition — crops-only farmer

**Verdict: Fully functional for technical acquisition — economics unproven (CRO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `order_input`, `get_input_market` | supplier shocks, bulk rules, deposits | source-verified |
| Reachable | delivered seed only | `pendingInputs` live | source-verified |
| Executed | catalog pricing + delivery dates, inventory units | live | source-verified |
| Guard | planting cannot consume undelivered seed | maybeActivate fix re-confirmed | source-verified |
| Economics | no crops-only margin | CRO-01 | committed-artifact |

## Trace

Input ordering, catalog pricing and delivery gating are live; undelivered seed cannot be silently consumed. No persona profitability claim (CRO-01).

## How to fix

Add crops-only seed drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
