# Ruleset and season contract

Cross-reference for invariants 4–6; full detail in [04-ruleset-contract.md](04-ruleset-contract.md), [05-system-order.md](05-system-order.md) and [06-season-seeds.md](06-season-seeds.md).

## Summary

- `src/farmbench/engine/run-config.ts#resolveRunConfig` always returns `rulesetId: 'realism_v1'`; an override with any other ruleset is rejected by `assertRunConfig` in `src/farmbench/engine/state/invariants-advanced-systems.ts`.
- `SPATIAL_DEFAULTS = {cellM: 1, zonesEnabled: true, gridEnabled: true}` and `resolveSpatialConfig` enforces 1/5/10 m; livestock defaults to `individual`.
- A legacy record that omits only `runConfig.rulesetId` ticked to physics-identical state after 4 ticks; `catalogSystemOptions` ignores the ruleset id. Omitting the whole `runConfig` does diverge (legacy `herd` default + `'farmbench'` weather seed fallback; finding F7).
- `runTick` rejects missing/extra/out-of-order/duplicate systems when `expected` is supplied (the `endPhase` default path); custom-system callers omitting `expected` are unguarded against subsets (finding F4).
- `assertCommonSeasonSeedSet` rejects mismatched/reordered seed sets; `effectiveSeedFor` and `planSeasonAttempts` are deterministic; season fingerprint `b2942628…` was stable across locales.

## Status

- Evidence class: `source-verified` + `runtime-probed` (all contracts above executed)
- Outcome: PASS with caveats F3, F4, F6, F7

## Status after implementation (2026-12-30)

- F3, F4, F6, F7 are implemented and verified (see [findings-and-fixes.md#Implementation status](findings-and-fixes.md#implementation-status)); no caveats remain on the ruleset/system-order contract.
