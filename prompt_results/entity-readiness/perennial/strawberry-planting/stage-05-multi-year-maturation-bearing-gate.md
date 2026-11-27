# Stage 5 — Multi-year maturation and bearing gate (`strawberry`)

**Verdict: Partially functional.** The one-year gate permits an in-year harvest and is honestly disclosed; the yield/price claim is only tagged, not validated.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `NOT_BEARING` while `age < bearingAgeYears` | S | `perennial-blocks.ts:449–450` | pass |
| Strawberry bearing age 1 → in-year age 1 passes | S | `perennial-blocks.ts:103`; `registry/perennial-blocks.ts:283` (`noMonetizationPath: false`) | pass |
| 365-day horizon permits an in-year harvest | S (arithmetic) | `age = 1` in establishment year, so gate is open | pass — source-derived |
| Provisional yield/price tagged unverified | S | `perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL:119–126`; `registry/perennial-blocks.ts:285–287` | pass (disclosure) |
| Provisional tag changes settlement or calibration | S | grep: tag only used in `registry/perennial-blocks.ts`; not in `catalog/provisional.ts` or settlement | fail P-13 |
| Second-year continuity exercised by shipped driver | S | no perennial calls in `src/farmbench/runner/**` | gap |

## Trace

`harvest_perennial_block` → handler `registry/perennial-blocks.ts:166–178` forwards seed → `harvestBlock` computes `age = 1`, passes the gate, applies the full factor → one lot and one non-advisory history record → no Night age advance needed → `get_perennial_profiles` explicitly attaches the provisional tag and sets `noMonetizationPath: false` → lot value enters inventory NAV; cash only if sale worked (stage 8) → invariants hold. The unverified yield/price is honestly labelled but is used at face value in `harvestBlock:475–477`; no discount, band or advisory-only settlement exists.
