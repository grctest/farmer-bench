# 05 — Hash binding

## Scope

Does the catalog bundle hash actually bind the tagged constants used by the run?

## Source trace

- `src/farmbench/catalog/loader.ts#hashCatalogBundle` hashes the catalog tables (calendar, crops, products, equipment, parcels, animals, markets, certifications, community, labour, apiary, finance, lender, grainHandling, events, documents, realism, sensors, varieties, water, landAuctions, optional domains).
- `src/farmbench/catalog/loader.ts#hashCatalogProvenance` separately hashes the source/provisional register projection: `constantId`, `confidence`, `tolerancePct`, `unit`, `evidenceKind`, `contentHash`, provisional `value`/`sourceId`, and the required-id set.
- `src/farmbench/engine/facade.ts#createRun` binds `catalogHash: catalog.hash`.
- `src/farmbench/runner/results.ts#ResultProvenanceSchema` has a `catalogHash` field but no `catalogProvenanceHash` field.
- `src/farmbench/season/reports.ts#writeSeasonReport` writes and re-checks `catalogProvenance`, but that hash does not travel in `AttemptManifest` / `ResultProvenance`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` compares `evidence.catalogProvenance.provenanceHash` to the live `hashCatalogProvenance()` and rejects drift; it does not compare a run's `catalogHash` to the live bundle hash.

## Seed-1 result (probe 3)

| Mutation | `hashCatalogBundle` | `hashCatalogProvenance` | Build accepted |
|---|---|---|---|
| Market `price_premium_pct` `2 → 150` | changes (`052868… → 374839…`) | unchanged | n/a (in-memory clone) |
| Crop `provenance.economics.confidence` `low → high` | changes (`052868… → d84002…`) | unchanged | n/a |
| Provisional `EXCHANGE_FEE_BPS` `value/tolerance/numeric` `1 → 999 / 90` | unchanged (`052868…`) | changes (`7b4dd9… → b772e5…`) | **yes** (`threw: false`) |

Also: `run.catalogHash === bundle.hash` is true, while `bundle.catalogProvenanceHash` (`7b4dd9…`) is a different digest and `run.catalogHash` never changes when register metadata changes.

## What works

- Any edit to catalog JSON values or to a catalog row's `provenance` tag changes `hashCatalogBundle`, and that hash is bound into the run, snapshot restore and dispatcher session.
- `hashCatalogProvenance` is a real digest of the register (row count, confidence, tolerance, evidence kind, content hash, provisional values) and is checked for live drift by the publication gate.
- `catalogProvenanceHash` is included in `LoadedCatalogBundle` and the season report.

## What is broken or missing

1. **The run-bound `catalogHash` does not bind the source/provisional registers.** The docs' phrase "the catalog bundle hash binds its tagged constants to a run" is only true for the catalog JSON rows' own `provenance` field, not for `SOURCE_REGISTER` / `PROVISIONAL_REGISTER` metadata. A register change leaves the run's `catalogHash` byte-identical (finding F2).
2. **`catalogProvenanceHash` is absent from `ResultProvenance` and `AttemptManifest`.** It is only in the season report and validity evidence. A result archive cannot prove which register metadata its tagged constants came from.
3. **No check ties the provisional register values to the live engine constants.** A register value of `999` for `EXCHANGE_FEE_BPS` is accepted while the engine uses `1` (`probe-03-hash-binding.seed1.out`).

## Fix

- Add `catalogProvenanceHash` to `ResultProvenanceSchema`, `AttemptRunConfigIdentity` and the score/result record, or fold `hashCatalogProvenance()` into `hashCatalogBundle`.
- In `evaluatePublicationGate`, also compare the attempts' recorded `catalogHash`/provenance hash against the live bundle/provenance hashes.
- Validate provisional numeric values against imported live constants at load.

## Evidence

- `probes/probe-03-hash-binding.seed1.ts` / `.out`.
- `probes/probe-02-bundle-and-registers.seed1.out`.
- `src/farmbench/catalog/loader.ts#hashCatalogBundle`, `#hashCatalogProvenance`.
- `src/farmbench/runner/results.ts#ResultProvenanceSchema`.
