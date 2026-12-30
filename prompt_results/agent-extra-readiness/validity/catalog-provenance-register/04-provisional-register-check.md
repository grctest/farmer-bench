# 04 — Provisional register check

## Scope

Trace provisional coverage and check whether provisional constants are fully enumerated.

## Source trace (live callers)

- `src/farmbench/catalog/loader.ts#buildCatalogBundle` calls `assertProvisionalRegister(PROVISIONAL_REGISTER)` and `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceSourceIds)`.
- `src/farmbench/catalog/provisional.ts#assertProvisionalEstimate` validates non-empty id/value/owner/issue, numeric-text agreement, tolerance range, unit and `sourceId === constantId`.
- `src/farmbench/catalog/provisional.ts#assertProvisionalRegister` rejects duplicate ids and invalid rows.
- `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage` rejects any low-confidence source row missing from the provisional register.
- `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` reads the register; `src/farmbench/engine/animal-enterprises.ts#FISH_CENTS_PER_LB` and `src/farmbench/engine/perennial-blocks.ts#fastBearingProvisionalHaircutPct` also consume register rows.

## Seed-1 result

- `PROVISIONAL_REGISTER` has 103 rows.
- `assertProvisionalRegister` passes; `assertProvisionalCoverage(103 rows, 96 low-confidence ids)` passes.
- `uncoveredLowConfidence` is `[]`.
- Removing `weather-annual-precipitation-mm` from the provisional list makes `assertProvisionalCoverage` throw `provisional register is missing low-confidence constants: weather-annual-precipitation-mm`.
- A malformed provisional row with empty owner/issue throws `provisional probe-bad-provisional needs an owner and issue`.

Evidence: `probes/probe-01-orientation.seed1.out`, `probes/probe-02-bundle-and-registers.seed1.out`.

## What works

Coverage is enforced live at `buildCatalogBundle`; the register is fully populated for every low-confidence source row, and rows have owner/issue/limitation metadata. This is not an advisory-only record: the fish price readout and the perennial haircut read it at runtime.

## What is broken or missing

1. **The value side is not checked against the engine constant.** A provisional row can be edited to a non-matching value consistent with its own numeric text, and bundle build still succeeds while the live constant is unchanged. In probe 3, setting `EXCHANGE_FEE_BPS` provisional value/tolerance to `999` / `90` produced `buildStillAccepted: { threw: false }` while `liveEngineConstant: 1` and `registerValueEditAcceptedWithMismatchedValue: true`. That means the tag can describe a value the run never uses (finding F2).
2. **Coverage is limited to low-confidence source rows.** Constants that are in the inventory but not in the source register are only checked via `assertCatalogConstantBindings`; there is no general "every provisional constant must have an owner" scan outside the register itself.
3. **The provisional gap report is not reachable by the agent** because the `get_observation` opt-in is rejected (see [01-orientation.md](01-orientation.md) and finding F3).

## Fix

- At load, compare provisional engine-backed rows to the live exported constant values and fail on drift, or generate the register from the constants.
- Expose the provisional gap list through `get_validity_status` or a proper `get_observation` input schema.

## Evidence

- `probes/probe-02-bundle-and-registers.seed1.ts` / `.out`.
- `probes/probe-03-hash-binding.seed1.ts` / `.out`.
- `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, `#assertProvisionalCoverage`, `#assertProvisionalRegister`, `#assertProvisionalEstimate`.
- `src/farmbench/catalog/loader.ts#buildCatalogBundle`.
