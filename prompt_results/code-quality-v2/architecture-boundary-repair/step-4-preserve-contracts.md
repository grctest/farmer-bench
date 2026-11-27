# Step 4 — Preserve contracts

Keep exported names reachable from the same barrel and keep tick-system registration and canonical order unchanged.

## Source-verified contracts to preserve

- `src/farmbench/engine/tick.ts:26-43` — `CANONICAL_SYSTEM_ORDER` has 16 slots; `:113-127` `assertSameSystemSet` rejects missing/extra names; `:130-149` `validateSystemOrder` rejects duplicates/out-of-order. Any refactor that moves a system factory must not alter this array.
- `src/farmbench/engine/systems.ts#standardSystemNames` and `#createStandardSystems` are the single expected-set authority (`lat.md/design-decisions.md:23-25`).
- `src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts` are the two anchoring boundaries (`lat.md/architecture.md:7`); `api:barrels` checks curated exports (`scripts/check-api-barrels.ts`, `lat.md/scripts-and-tooling.md:39`).
- `src/farmbench/engine/system-seed.ts#systemSeed` is a dependency-free seed resolver (file is 268 bytes with no imports), explicitly cited as the leaf pattern in `lat.md/design-decisions.md:79-81`.
- Established leaves all exist at the cited paths (source-verified with `ls`): `lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `compliance-constants.ts`, `tools/registry/info-common.ts`, `system-seed.ts`.

## Proposed safeguards for F1

1. If `FORAGE_STORAGE` moves to `forage-constants.ts`, keep `export { FORAGE_STORAGE, FORAGE_STORAGE_CAPACITY_KG, type ForageStorageId, isForageStorageId } from './forage-constants.ts';` in `forage.ts` so all existing importers and `api:check` export fingerprints are unchanged.
2. If a context field is added, extend only `TickSystemContext` (`tick.ts:49-53`) or the already-documented `LivestockHerdTickContext` (`livestock-tick.ts:148`); do not add a new cross-layer import.
3. Re-run `bun run api:check`, `bun run api:barrels`, `bun run golden` and `bun run reference:check` after the refactor; all were green when run this session (see step 6).
4. Do not touch `CANONICAL_SYSTEM_ORDER`, `standardSystemNames`, or `tests/golden/**`.

## Verdict

No current contract violation was found; the safeguards are constraints on the proposed cycle repair, not existing defects.
