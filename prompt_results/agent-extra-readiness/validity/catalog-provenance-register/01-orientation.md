# Stage 1 — Orientation

## Documented intent

`lat.md/catalog-domains.md#Registers and realism data` states that provisional estimates and source records make modeling assumptions auditable, and names the exact helpers: `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` tags uncalibrated values, `assertProvisionalCoverage` enforces coverage, `source-register.ts#SOURCE_REGISTER` cites sources, and `assertSourceRegister` rejects unsourced constants. `lat.md/catalog.md#Catalog bundle` adds that a single content hash pins every domain table a run starts from. An agent should therefore be able to see which constants require a tag before it acts.

## Probe

`runCli(['catalog','check'])` at `--seed 1` defaults returned `catalogHash: 22b2ffe4…` with counts (15 crops, 61 products, 5 market channels) but no required-set, coverage, or tag verdict. `TOOL_REGISTRY` name scan for `/register|provenance|provisional|source|catalog/` returned only `register_infrastructure_asset` and `register_species_detail`. `invokeTool('get_source_register')` returned `{ok:false, code:'UNKNOWN_TOOL'}`.

## What works

- The registers are shipped and internally valid: direct probe calls to `assertSourceRegister(SOURCE_REGISTER)`, `assertProvisionalRegister(PROVISIONAL_REGISTER)` and `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowIds)` all returned `PASS`.
- Coverage data is complete within the registers: 87 source rows, 87 provisional rows, 87 required ids, `aggregateCoverage` 87/87 (100%), `untaggedProvisional` empty.
- Catalog load is deterministic and produces an observable hash.

## What is broken or missing for an agent

- No public tool or observation field exposes the required constant ids, coverage gaps, or confidence levels. The agent cannot answer "does this price need a source tag?" from the tool surface.
- The helpers that would answer that question have **zero live callers** (see `findings-and-fixes.md` F1), so even an operator invocation cannot trigger them.
- `input-schema-fallbacks.ts` exposes price argument keys (`priceCentsPerBu` at `:99`, `priceCents`/`salePriceCentsPerKg` at `:193-194`) but no provenance/tag keys, so a native tool caller has no tag channel at all.

## Fix

Expose `get_catalog_provenance` from `tools/registry/observe.ts#observeToolEntries` and add a bounded `provenanceGaps` field to `engine/observe.ts:667 buildObservation`; wire the helpers from F1 into `catalog/loader.ts:286 buildCatalogBundle` so the observed gap set is derived from production code, not a separate probe.
