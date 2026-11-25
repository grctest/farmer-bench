# Step 4 — Preserve contracts (proposed guarantees)

Every contract below must remain byte/name/order-identical after any of the proposed moves. No code was changed in this audit.

## Public export surface

The moved names are currently reachable from public barrels; each owner must re-export them so the export set is unchanged:

- `src/farmbench/public/engine.ts:159` — `ObservabilityLevel`; `:174` — `PerturbationProfileId`.
- `src/farmbench/public/engine-core.ts:190` — `ObservabilityLevel`; `:193` — `PerturbationProfileId`.
- `src/farmbench/public/ops-runner.ts:154` — `createRunResultRecord`; `:213` — `STANCES`.

Re-exporting `ObservabilityLevel`, `PerturbationProfileId`, `STANCES`, `isStance`, `isObservabilityLevel`, `isPerturbationProfile`, `parseCliOptions`, the flag builders, `runProvenanceFromState`, `seasonManifestPath`, `isSeasonManifestBundle`, and the run-result record helpers from their original owners keeps `src/farmbench/index.ts` / `public-engine.ts` / `ops-surface.ts` sets equal (`scripts/check-api-barrels.ts` gate described in `lat.md/scripts-and-tooling.md:31`; manifest at `src/farmbench/api-manifest.json`). Do not change `src/farmbench/api-manifest.json` as part of a pure relocation.

## Tool contracts

- `foundationToolEntries` is a static ordered array at `tools/registry/foundation.ts:859`; it is spread into the registry at `tools/registry.ts:189` and imported at `:36`. Tool names, aliases, and array order must not change when adding a `dataDir` input.
- E2 handler call sites at `foundation.ts:590` (`runProvenanceFromState`), `:644` (`seasonManifestPath`, `loadSettings`), and `:651` (`isSeasonManifestBundle`) must keep the same result codes and payload shapes; only the source of the primitives changes.

## Engine / tick contracts

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` and `assertSameSystemSet` (`lat.md/design-decisions.md:17`) must stay unchanged: no system is added, removed, or reordered by these leaf moves.
- `LivestockHerdTickContext` at `engine/livestock-tick.ts:123`, `updateLivestock` at `:150`, its call at `:980`, and the owner's type-only import at `:39` / supplied function at `engine/livestock.ts:27,494` already realize the sanctioned context-injection pattern (`lat.md/design-decisions.md:59`); leave it intact.
- The five+ established leaves (`engine/lease-shared.ts`, `engine/livestock-constants.ts`, `engine/labour-ramp.ts`, `engine/compliance-constants.ts`, `tools/registry/info-common.ts`, `engine/system-seed.ts#systemSeed`, listed at `lat.md/design-decisions.md:59`) are not renamed or moved.

## Persistence and hash contracts

- `persistence/run-store.ts` hash verification and `persistence/migrations.ts#SCHEMA_VERSION` (`lat.md/provenance-integrity.md:23-35`, `lat.md/persistence-formats.md`) must remain byte-identical; relocating `PHASES` (`engine/clock.ts`) and score-shape helpers (`engine/scoring.ts`) must not change serialized shapes.
- `runProvenanceFromState` seam key `__farmbenchRunProvenance` (`runner/run-provenance.ts:63`) and the out-of-band rule (`:113-117`) stay in the moved leaf unchanged so canonical hashes (which exclude it) are unaffected.
- Golden no-op hashes (`tests/golden`, `lat.md/testing.md:19-23`) and the reference-year artifact (`README.md:3,48`) must be unaffected: none of the proposals changes physics, system order, RNG draws, or serialization.

## Type caution

`ObservabilityLevel` is declared twice with different domains: `runner/observability.ts:19` (`full|noisy|delayed|missing`) and `engine/state/advanced-systems-state.ts:5` (`full|noisy|delayed`); `PerturbationProfileId` likewise at `engine/state/advanced-systems-state.ts:7-12` and `runner/perturbation.ts:12-17`. Consolidating into `core/run-vocabulary.ts` (proposal 3.1) must pick a canonical union deliberately and preserve the public types cited above; silently narrowing or widening is a type-contract change and is out of scope for a mechanical relocation.
