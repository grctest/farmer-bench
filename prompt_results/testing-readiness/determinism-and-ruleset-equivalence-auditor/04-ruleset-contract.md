# Invariant 4 — Ruleset contract and legacy equivalence

**Verdict: PASS with caveats** (`runtime-probed` + `source-verified`; caveat findings F3/F6/F7 in [findings-and-fixes.md](findings-and-fixes.md)).

## Intent (docs)

- `lat.md/architecture.md#Rulesets and comparability`: `RunConfigSelection` has no ruleset switch; `resolveRunConfig` always resolves `rulesetId: 'realism_v1'`; `SPATIAL_DEFAULTS` pins `cellM: 1` with zones and grid on; difficulty only changes capital, event frequency and observation fidelity.
- `lat.md/catalog.md#Run configuration`: `resolveSpatialConfig` fixes `1 m` cells with zones and grid enabled; `catalogSystemOptions` accepts a ruleset id but does not use it because the sole ruleset is `realism_v1`.
- `lat.md/state-model.md#Core and extensions`: optional extension keys are omitted when absent so standard hashes stay stable.
- `lat.md/livestock.md` (detail levels): `livestock.detail` `herd` is the legacy-exact path; cohort/individual add per-head state.

## Source verification

- `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 205) returns literal `rulesetId: 'realism_v1'`, `spatial` from `resolveSpatialConfig`, and `livestock: { detail: 'individual' }`.
- `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (line 85) = `{cellM: 1, zonesEnabled: true, gridEnabled: true}`; `resolveSpatialConfig` (line 115) admits only 1/5/10 m and defaults zones/grid to true.
- `src/farmbench/engine/systems.ts#catalogSystemOptions` ignores `_rulesetId` and builds the same options for any ruleset id.
- `src/farmbench/engine/facade.ts#mergeRunConfig` merges a caller-supplied `runConfig`, but `assertRunConfig` (`src/farmbench/engine/state/invariants-advanced-systems.ts`) rejects any `rulesetId` other than `undefined` or `'realism_v1'`.
- `src/farmbench/engine/livestock.ts:548` uses `state.runConfig?.livestock?.detail ?? 'herd'`; `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` returns the herd untouched when `detail === 'herd'` and no cohort seam exists.

## Runtime probes

| Probe | Result |
|---|---|
| `resolveRunConfig(catalog, {})` | `rulesetId = realism_v1`; `spatial = {cellM:1, zonesEnabled:true, gridEnabled:true}`; `livestock.detail = individual` |
| `resolveSpatialConfig()` | `cellM = 1`; `resolveSpatialConfig({cellM: 3})` throws `RangeError` |
| `createRun` with `runConfig.rulesetId = 'legacy_v0'` | rejected (`assertRunConfig` threw) |
| `createRun` with `runConfig.livestock.detail = 'bogus'` | rejected |
| `catalogSystemOptions(catalog, 'realism_v1')` vs `'legacy_v0'` | identical option shape (`rulesetAgnostic: true`) |
| Legacy state with **only `runConfig.rulesetId` removed**, 4 ticks | physics identical after stripping `runConfig`: `canonicalHash` equal (`fullVsNoRuleset_afterStrip: true`); the only diff was the literal `runConfig.rulesetId` field |
| Legacy state with the **whole `runConfig` removed**, 4 ticks | **diverges** — see caveat below |

### Caveat: whole-`runConfig` legacy records

With `runConfig` entirely absent, the engine falls back by design (`livestock.detail ?? 'herd'`, `runConfig?.weatherSeed ?? 'farmbench'`, `observability ?? 'full'`). The probe showed divergence in live-stock per-head seams and machine lay-up notice ordering, not in the ruleset. That is consistent with the documented legacy `herd` default, but a "legacy record" that omits the whole config block is **not** physics-identical to a `realism_v1` record. Only omitting `rulesetId` (while keeping the rest of `runConfig`) is physics-identical. See F7.

### Caveat: selection field ignored

`resolveRunConfig(catalog, { livestockDetail: 'herd' })` still returned `{ detail: 'individual' }`; `createRun({ livestockDetail: 'herd' })` silently drops the selection. The single-mode intent is consistent, but the accepted `RunConfigSelection.livestockDetail` field is dead. See F3.

### Caveat: zone/grid flags unread

`zonesEnabled`/`gridEnabled` are stored in `runConfig.spatial` but never read outside `run-config.ts` (see F6). The single-mode defaults and `SPATIAL_DEFAULTS` are correct; the flags are dead toggles.

## Conclusion

The core ruleset contract holds: `realism_v1` is the sole accepted ruleset, `resolveRunConfig` always stamps it, spatial geometry is pinned to 1 m with zones and grid, and omitting `rulesetId` does not change physics. The three caveats are contract-hygiene findings, not physics divergence on the live path.

## Implementation status (2026-12-30)

Caveats F3, F6 and F7 are fixed and verified — see [findings-and-fixes.md#Implementation status](findings-and-fixes.md#implementation-status): `resolveRunConfig` now honours `selection.livestockDetail`, `resolveSpatialConfig` always pins zones/grid on, and `restoreRun` fills the single-mode `runConfig` for legacy snapshots that omit it.
