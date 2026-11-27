# Stage 7 — Comparability

A pivot run with an enlarged domain set must stay deterministic and comparable under the same ruleset.

## Intent (docs)

`lat.md/architecture.md#Rulesets and comparability` requires standard runs to be bit-identical with or without realism code; `lat.md/simulation.md#Determinism` fixes seed-addressed draws.

## Source-verified

- System identity for a run is keyed by `catalog.hash`, competitor presence and `rulesetId` in `facade.ts#SYSTEM_SET_CACHE` (`facade.ts:275-299`) and by the same tuple in `systems.ts#catalogSystemOptions:71-120`. Adding livestock/bees/machines changes `FarmState`, not the catalog hash or ruleset, so the cached system set is reused and tick physics stay identical.
- Each seeded system derives its draws from `engine/system-seed.ts#systemSeed(context)` rather than ambient state, so growing a domain changes which state a system reads but not the draw sequence of another system.
- `runTick` asserts exact system names and canonical order on every phase (`tick.ts:87-90`), and `assertStateInvariants` runs after the tick (`:102-104`), so a domain activation that corrupted the system set would throw rather than silently diverge.

## Limit

The benchmark exposes `domains` in observation (`observe.ts:2441`) but no system-name list, so a *provider* cannot independently prove comparability from its own observation (F2); this is an observability gap, not a physics divergence.

## Verdict

**Functional.** Comparability holds in source for same-ruleset pivots with a larger domain set.
