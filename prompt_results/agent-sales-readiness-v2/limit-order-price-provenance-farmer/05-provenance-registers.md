# Provenance registers

## Scope

Do `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the quoted base prices, or are they dead data?

## Evidence

- `source-verified`: neither register is dead in general. `PROVISIONAL_REGISTER` is asserted by `src/farmbench/catalog/loader.ts` (`assertProvisionalRegister`, `assertProvisionalCoverage`) and projected by `src/farmbench/catalog/evidence-status.ts` and `src/farmbench/validity/catalog-provenance.ts`. `SOURCE_REGISTER` is asserted by `assertSourceRegister` / `assertSourceRegisterRequired` / `assertSourceRegisterCitationsResolve`, consumed by calibration and exposed in evidence status.
- `source-verified`: no row in `PROVISIONAL_REGISTER` or `SOURCE_REGISTER` has a constant ID for a crop base price. `PROVISIONAL_REGISTER` covers weather, soil, GDD, drying, FSA reference prices and similar quantities; `SOURCE_REGISTER` covers those same constants. Neither contains `corn-base-price`, `crop-base-price`, or any per-crop quote row.
- `source-verified`: `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` are therefore live registers, but they do not back the quoted base prices.
- `runtime-probed`: `catalogProvenanceRegister({limit: 500})` returns `{"total":103,"sourced":17,"decision":2,"provisional":84,"untagged":0}` with **zero** rows whose ID contains `base` or `price` that correspond to a crop base price; no crop quote ID is registered or inventoried. `catalogConstantIds()` (`src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS`) inventories only `EXCHANGE_FEE_BPS`, `AUCTION_COMMISSION_RATE` and `MALTING_PREMIUM_CENTS_PER_BU`.
- `runtime-probed`: the price provenance emitted by the engine for corn is `sourceId: "catalog:corn#provenance.economics"` with `confidence: "low"` — it points into crop JSON, not to any `SOURCE_REGISTER` row. `catalogProvenanceRegister` never sees it because crop base prices are not among its constant IDs.
- `source-verified`: `src/farmbench/tools/registry/observe.ts#observeToolEntries` exposes `evidenceStatusSummary` and, only with `includeProvenanceGapReport`, a `provenanceGapReport`; neither includes a crop-base-price entry. `src/farmbench/catalog/economics.ts#provenanceGaps` only reports `economics` as an untagged/low-confidence field, not as a bounded quote value.

## What works

- Both registers are loaded, validated, and projected into evidence; the provenance infrastructure itself is live.
- The catalog provenance projection correctly classifies inventory constants and reports untagged/provisional gaps.

## What is broken or missing

- The documented contract in `lat.md/catalog-domains.md#Registers and realism data` says provisional estimates and source records make modeling assumptions auditable; crop base prices are an exception: they are `estimate`/`low` in catalog JSON and absent from both registers.
- A `priceSourceId` returned to an agent implies a registered source. In fact it resolves to a catalog path whose `provenance.economics` block has no `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` row, so an agent cannot tell whether the quote has an owner, tolerance, issue or evidence file.

## Fix

- Add one `SOURCE_REGISTER` or `PROVISIONAL_REGISTER` row per crop base price (for example `crop-base-price-corn`, `crop-base-price-soybean`) and add the same IDs to `CATALOG_CONSTANT_BINDINGS`.
- Include crop base-price constant IDs in `REQUIRED_SOURCE_CONSTANT_IDS`, or add a dedicated `assertCropBasePricesRegistered` check in `src/farmbench/catalog/loader.ts` so a catalog quote with no register row fails bundle assembly.
- Make `catalogProvenanceRegister` return the registered entry and status for each `catalog:*#provenance.economics` source so the evidence surface and agent price read agree.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: `catalogProvenanceRegister`, register scan, seed-1 provenance output
- Outcome: **registers are live but do not back crop base prices**
