# Invariant 4 — Ruleset contract

**Verdict: UNGUARDED.** Unknown rulesets fail closed, but explicit rule flags change `standard` hashes and `realism_v1` wires physics beyond the documented spatial/cohort fidelity. The "standard hashes stay identical with or without realism code" contract is not enforced for callers that pass flags.

## Intent (docs)

- `README.md#Rulesets` (`:11-14`) — `standard` is legacy whole-field/herd behavior; `realism_v1` adds sub-field zones/grid and cohort/individual detail; "standard runs are bit-identical with or without the realism code present: absent zone/grid/cohort keys are legacy-identical by contract"; never mix rulesets on one leaderboard.
- `lat.md/architecture.md#Rulesets and comparability` — standard/realism share code but not leaderboards or physics assumptions.
- `lat.md/design-decisions.md#Realism behind data presence` — standard runs never allocate realism structures.
- `lat.md/catalog.md#Run configuration` — ruleset/space/detail/difficulty/observability are explicit inputs that never change rules or scoring semantics.

## Reality (source)

- `src/farmbench/engine/run-config.ts#parseRulesetId` (`:58-63`) rejects anything outside `{standard, realism_v1}` — **guarded**.
- `#STANDARD_SPATIAL` (`:37-41`) / `#REALISM_SPATIAL` (`:44-48`) pin defaults; `#resolveSpatialConfig` (`:90-107`) forces zones/grid off for standard but **honors an explicit `cellM`** (`:95-96`, `:100`).
- `#resolveLivestockDetail` (`:111-126`) accepts **any** valid override even for standard (`:115-123`; comment at `:121-122` explicitly says "PRE allows the flag to be recorded"), and returns `cohort` by default for realism (`:125`).
- `#resolveRunConfig` (`:190-249`) writes `rulesetId`, `spatial`, `livestock.detail`, difficulty, observability and profile ids into `RunConfigState`; `#applyRunConfigToState` (`:283-338`) stores it on `FarmState.runConfig` (`:336`), so it is included in `stateHash`.
- `src/farmbench/engine/systems.ts#catalogSystemOptions` (`:67-94`) returns `{}` for standard (`:76`) but for realism passes `equipment`, `climateCatalog`, `ecosystemPrograms` and a **supply-shock system** (`:78-93`). `#standardSystemNames` (`:106-123`) therefore includes `supplyShocks` only for realism (`:119`); `#createStandardSystems` (`:126-178`) wires it at `:161-163`.
- `src/farmbench/engine/facade.ts#endPhase` (`:229-285`) builds system options via `catalogSystemOptions` using the state's `rulesetId` (`:239-242`); dispatcher does the same at `src/farmbench/runner/dispatcher.ts:320-332`.

## Runtime evidence (seed 1, `probe-ruleset.ts`)

| Config | `runConfig` | Opening `stateHash` | Opening NAV | Catalog option keys | Systems |
|---|---|---|---|---|---|
| default (`{seed:'1'}`) | `undefined` | `a103cd896d9459bcb67780936c0fec45a184653d6e3ff3b7cf8cc7361586d3f3` | 26,586,000¢ | `[]` | climate, events, scheduler, agronomy, livestock, apiary, machinery, labor, markets, finance |
| explicit `rulesetId:'standard'` | `standard` / `herd` / `cellM:10` | `b1305710d1d038a48167bed5934de0847920f21ae15e9771abf56170096fb158` | 26,586,000¢ | `[]` | same as default |
| `standard` + `livestockDetail:'cohort'` | `standard` / **`cohort`** | `5e366e6e8870fbd3048c4efb615fd8d4b4ecb49adf1b23eb82e8a190c48bdd0e` | 26,586,000¢ | `[]` | same as default |
| `standard` + `spatial.cellM:1` | `standard` / `herd` / **`cellM:1`** | `6268d7cdfd82e4f30306863d9943c28fa643c2f8992950630be3720fbc4ff5db` | 26,586,000¢ | `[]` | same as default |
| `realism_v1` | `realism_v1` / `cohort` / `cellM:1` zones+grid | `245d60cca3422f84e68ff17b6c9b0efb20eb7bc593530628ff0b33da8b76e7c8` | 26,586,000¢ | `climateCatalog, ecosystemPrograms, equipment, supplyShocks` | **+ `supplyShocks`** |

Also: `parseRulesetId('bogus')` was **REJECTED** (`--ruleset must be one of standard, realism_v1`) and `resolveLivestockDetail('standard','cohort')` returned `cohort`.

### Divergences against intent

1. Four `standard` configurations with identical economics (same opening NAV) have four different state hashes. The doc's "absent zone/grid/cohort keys are legacy-identical" holds only for the *default* no-flag path; an explicit standard flag or a cellM/detail override writes a hashed `runConfig` seam.
2. `realism_v1` adds a tick system (`supplyShocks`) and passes equipment/climate/ecosystem catalogs — physics changes that README/architecture do not disclose. This is allowed only if rulesets are never compared on one leaderboard; the contract does not mechanically enforce that separation.
3. Because `catalogSystemOptions` keys off `rulesetId`, the presence of realism code in the binary is not what changes a standard run — but the presence of a *flag* is, which is the comparability-relevant hazard.

No standard-vs-realism hash equality was expected or observed at the state level (runConfig legitimately differs); the failure is that **explicit standard flags are not hash-neutral**.

## Cross-relevance to agent-readiness-v2

This finding was already recorded there and is confirmed here:

- `agent-readiness-v2/crops-only-farmer/stage-7-profit.md:42,49` — F-14/F-15; `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md:132-143` — F-14 cites `run-config.ts#resolveLivestockDetail:111-126`, F-15 cites `systems.ts#catalogSystemOptions:82-86`; exact fixes at `:136`, `:143`.
- `agent-readiness-v2/crops-only-farmer/stage-3-work-orders.md:27,33` — F-14 fix proposed in `parseRunConfig` (`run-config.ts:194-201`).
- `agent-readiness-v2/crops-only-farmer/stage-4-tending.md:28` — F-15: do not compare rulesets on one leaderboard.
- `agent-readiness-v2/precision-agronomy-farmer/stage-4-imagery-and-prescriptions.md:15` — `variable_rate_apply` fails under `standard` because zones are realism-only; a related standard/realism surface asymmetry (different finding, same theme).
- `agent-readiness-v2/adaptive-strategy-switching-farmer/stage-7-outcome.md:11` — ruleset cannot be switched mid-run; `parseRulesetId` fails closed (confirmed).

## Proposed fixes (prose only)

1. In `src/farmbench/engine/run-config.ts#parseRunConfig`/`#resolveRunConfig`, reject a non-`herd` `livestockDetail` and any non-default `spatial` override when `rulesetId === 'standard'` (the F-14 fix), so an explicit standard flag cannot change the legacy hash.
2. Either document `supplyShocks`, `equipment`, `climateCatalog` and `ecosystemPrograms` as part of `realism_v1` physics in `README.md#Rulesets` and `lat.md/architecture.md#Rulesets and comparability`, or gate them behind separate explicit flags so realism changes only spatial/cohort fidelity (the F-15 fix).
3. Enforce leaderboard separation mechanically: tag result provenance with `rulesetId` (already in `runConfig`) and have `src/farmbench/runner/results.ts#buildLeaderboard` / validity V1 reject a board that mixes rulesets, rather than relying on the prose rule.
4. Add a golden-style regression asserting that `createRun({seed:'1'})` and `createRun({seed:'1', rulesetId:'standard'})` produce the same `stateHash` once fix 1 lands.
