# Decision boundary 1 — no invented bearing age

## Prompt requirement

The perennial helper must not return an arbitrary years-to-bearing value. A bearing age left as a product decision must not be turned into a convenient default at the boundary.

## Docs read

- `lat.md/crops.md#Orchard and perennial husbandry` (line 142) and `#Block profiles and paid care` (line 154): `PERENNIAL_PROFILES` publishes apple, grape, peach, cherry and a one-year-bearing strawberry profile with bearing ages, care windows, establishment costs, yield and price bands; `get_perennial_status` reports years-to-bearing and flags payback beyond the 365-day scored horizon.
- `lat.md/design-decisions.md#Evidence over claims` (line 57): a plausible number is not an implementation.
- `lat.md/scoring.md#NAV and outcomes` (line 9): what a fabricated asset or yield would wrongly add to NAV.

## Source verified

| Symbol | Location | Behaviour |
|---|---|---|
| `PERENNIAL_RUN_HORIZON_YEARS` | `src/farmbench/engine/perennial-blocks.ts:109` | `Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1; horizon is derived, not a literal |
| `PERENNIAL_PROFILES` | `src/farmbench/engine/perennial-blocks.ts:112` | apple 4, grape 3, peach 3, cherry 5, strawberry 1 `bearingAgeYears`; each also carries `establishmentCostCentsPerAcre`, `yieldLbPerAcreAtBearing`, `priceCentsPerLb` |
| `FAST_BEARING_PERENNIAL_PROVISIONAL` | `src/farmbench/engine/perennial-blocks.ts:205` | strawberry band is tagged provisional, registered in `PROVISIONAL_REGISTER` (`perennial-fast-bearing-yield-price`) with a 50% haircut |
| `establishBlock` | `src/farmbench/engine/perennial-blocks.ts:397` | rejects an unknown crop profile with `UNKNOWN_PRODUCT` (also refuses occupied fields, missing cash) |
| `perennialBlockView` | `src/farmbench/engine/perennial-blocks.ts:1523` | `yearsToBearing = max(0, profile.bearingAgeYears − ageYears)`; returns `undefined` when the profile is missing (no fallback number) |
| `harvestBlock` | `src/farmbench/engine/perennial-blocks.ts:961` | `if (age < profile.bearingAgeYears) return { ok: false, code: 'NOT_BEARING' }` (line 980) |
| `establish_perennial_block` tool | `src/farmbench/tools/registry/perennial-blocks.ts:144` | closed schema (`additionalProperties: false`); no `bearingAgeYears`, `fixedCostCentsPerAcre` or `yieldLbPerAcreAtBearing` input; `isPerennialCropId` → `UNKNOWN_PRODUCT` |
| `get_perennial_profiles` tool | `src/farmbench/tools/registry/perennial-blocks.ts:582` | publishes bearing ages, care windows, establishment cost, yield/price bands and `noMonetizationPath` |
| `get_perennial_status` tool | `src/farmbench/tools/registry/perennial-blocks.ts:639` | `yearsToBearing` is `null` for an unknown profile; otherwise `profile.bearingAgeYears − ageYears` |

## Runtime observations (seed 1)

| Probe | Result | Evidence class |
|---|---|---|
| `get_perennial_profiles` | `OK`; publishes the five published profiles with derived bearings; horizon is 1 crop year | runtime-probed |
| `establish_perennial_block { cropId: 'olive' }` | `UNKNOWN_PRODUCT` (rejected); state unchanged; NAV `22,137,700` unchanged | runtime-probed |
| `establish_perennial_block { cropId: 'apple', bearingAgeYears: 1, fixedCostCentsPerAcre: 1, yieldLbPerAcreAtBearing: 99999 }` | `VALIDATION_ERROR` with three `must NOT have additional properties` issues; state and NAV unchanged | runtime-probed |
| `get_perennial_status { yearsToBearing: 0 }` | `VALIDATION_ERROR` (closed schema); state unchanged | runtime-probed |
| `get_perennial_status` on an apple block (constructed state) | `OK`; `yearsToBearing: 3`, `paybackBeyondHorizon: true`, horizon warning text | runtime-probed |
| `harvest_perennial_block` on apple block | `NOT_BEARING`; NAV unchanged | runtime-probed |
| `harvest_perennial_block` on a field with no block | `NO_PERENNIAL_BLOCK`; NAV unchanged | runtime-probed |
| `get_perennial_status` on a corrupted block with `cropId: 'olive'` | `OK`; block reports `yearsToBearing: null`, `realizableValueCents: null`, `paybackBeyondHorizon: false` | runtime-probed |
| `perennialBlockView` of the same corrupted field | `undefined` (no fabricated profile) | runtime-probed |

## Boundary assessment

- **No arbitrary value is emitted.** The only bearing-age numbers are the published profile constants. An unknown crop cannot reach a block through the public tool, and an unknown stored profile yields `null`/`undefined` rather than a default.
- **Caller authority is refused.** All three attempts to inject bearing age, establishment cost or yield through the tool's closed schema return `VALIDATION_ERROR`; no partial acceptance or `ignoredArgs` pass-through.
- **The horizon is explicit.** `PERENNIAL_RUN_HORIZON_YEARS` is derived from `DAYS_PER_CROP_YEAR`, and the profile/status paths expose the horizon decision (`paybackBeyondHorizon`, `bearsWithinHorizon`); the code does not silently pick a longer horizon to make an orchard look viable.
- **The provisional band is tagged, not presented as calibrated.** The strawberry profile carries `provisional` metadata; the other profiles are code-level profile constants, as the docs describe them (they are not labelled as externally calibrated).

## State changes and score effects

| Action | State change | Cash / NAV |
|---|---|---|
| Rejected unknown crop | none (same state reference) | 0 / 0 |
| Rejected caller override | none | 0 / 0 |
| Rejected harvest before bearing | none | 0 / 0 |
| Apple block status read | none (read-only) | 0 / 0 |

## Note on the opening cash

On seed 1 the farm has one 40-acre field and `10,000,000` cents. The cheapest published profile is strawberry at `600,000` c/acre × 40 = `24,000,000` c, so no block can be established from the opening state without first growing cash. The `INSUFFICIENT_CASH` refusal (`rawCode: INSUFFICIENT_FUNDS`) is the expected economic gate; it is reported as informational F5 in [findings-and-fixes.md](findings-and-fixes.md).

## Related observation (F3)

In `get_perennial_status`, a block whose crop profile is missing returns `yearsToBearing: null` but `paybackBeyondHorizon: false` because the comparison is guarded by `yearsToBearing !== null`. That is a conservative readout of one corrupted state (reachable only by tampering with persisted state), but it treats an unknown profile as in-horizon. The exact fix is listed as F3 in [findings-and-fixes.md](findings-and-fixes.md).
