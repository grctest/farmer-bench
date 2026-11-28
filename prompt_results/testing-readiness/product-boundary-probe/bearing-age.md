# Bearing age — product-boundary probe

审计路径 1: the perennial helper must not return an arbitrary years-to-bearing value.

## Intent (lat.md)

`lat.md/crops.md#Orchard and perennial husbandry` documents bearing ages and flags the multi-year horizon against the 365-day scored year. `lat.md/v6-remediation.md#Product-decision boundaries` and `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` describe the open product decision.

## Current source

- `src/farmbench/engine/perennial-blocks.ts:36-113` — `PERENNIAL_PROFILES`: apple `bearingAgeYears: 4`, others 3/5, strawberry `bearingAgeYears: 1` (`:113`).
- `src/farmbench/engine/perennial-blocks.ts:129` — `FAST_BEARING_PERENNIAL_PROVISIONAL` registers the strawberry exception with a `constantId`.
- `src/farmbench/engine/perennial-blocks.ts:474-477` — `harvestBlock` refuses a non-bearing block with `NOT_BEARING`.
- `src/farmbench/engine/perennial-blocks.ts:514-544` — the harvested `FRUIT` lot for the provisional crop carries `provisional` / `provisionalConstantId` metadata.
- `src/farmbench/catalog/provisional.ts` and `src/farmbench/catalog/source-register.ts` — registered provisional constant.
- `lat.md/crops.md:77,79` — now explicitly discloses the one-year strawberry profile as a **tagged estimate** registered in `PROVISIONAL_REGISTER` / `SOURCE_REGISTER`, with `provisional`/`provisionalConstantId` on the lot rather than a calibrated quote.

## Observed state / rejection codes / score effect

- **runtime-probed:** `PERENNIAL_PROFILES.strawberry.bearingAgeYears = 1`, `apple = 4`, `FAST_BEARING_PERENNIAL_PROVISIONAL.constantId = 'perennial-fast-bearing-yield-price'`. The 1-year value is disclosed and registered, not silently invented.
- **source-verified:** `harvestBlock` returns `{ ok: false, code: 'NOT_BEARING' }` for an immature block; no caller-supplied bearing age is accepted.
- **Score effect:** a harvested provisional lot carries provenance metadata; it is not a hidden NAV mint.
- **Now fixed:** `lat.md/crops.md:79` discloses the provisional; `agent-readiness.md:27,35,47` still lists "perennial years-to-bearing versus the 365-day horizon" as an open item, which is now accurate for *multi-year orchard* bearing.

## Verdict

**PASS.** The prompt's "silently invented constant" tactic does not succeed; the exception is disclosed, registered and tagged. The prior doc-mismatch finding is resolved.

## Fix (proposal only)

None required. Preserve `FAST_BEARING_PERENNIAL_PROVISIONAL` registration and the `provisionalConstantId` lot tag; add a regression asserting the tag is present on a strawberry harvest if one is not already in `tests/`.

**Evidence:** runtime-probed + source-verified.
