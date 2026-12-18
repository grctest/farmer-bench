# Findings and fixes — standard-flag-neutrality farmer

**Verdict: READY-WITH-CRITICAL-GAPS.** An explicit spatial override *equal to* `SPATIAL_DEFAULTS`
resolves to identical config and therefore hashes identically — that half of the lens works. But
every non-default spatial value is stamped into hashed state with **no effect on physics or NAV**,
so an explicit `gridEnabled: false` or `cellM: 5` silently changes `stateHash` while zones and the
1 m grid keep running. That is the "different hash, identical NAV" seam, confirmed in this
checkout. No runtime probe was run; all findings cite file/symbol pairs and live-caller chains.

## Severity-ranked findings

### F1 [High] `zonesEnabled` / `gridEnabled` are hashed but gate no physics

- **Where / live-caller chain:** `src/farmbench/runner/scripted.ts#ScriptedRunOptions.spatial:132`
  → `createScriptedFarmSession` (`scripted.ts:189`) → `src/farmbench/engine/facade.ts#createRun`
  (`:151–189`) → `src/farmbench/engine/run-config.ts#resolveRunConfig` (`:202–296`; calls
  `#resolveSpatialConfig` at `:206`) → `#applyRunConfigToState` (`:405–468`, `runConfig: config`
  at `:466`) → `src/farmbench/engine/facade.ts#stateHash` (`:443–445`, `canonicalHash(state)`).
- **Why it is broken:** `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (`:606–610`)
  checks only `field.gridRef !== undefined && field.zones !== undefined`; it never reads
  `state.runConfig.spatial.gridEnabled` or `.zonesEnabled`. A repo-wide grep of `src/` finds **no**
  consumer of those two fields outside the type, `assertRunConfig`, the resolver and the stamp.
  `#applyGridTickToState` (`:1581`, `:1600–1601`) therefore keeps allocating/advancing rasters and
  zone code keeps running. `src/farmbench/engine/scoring.ts#scoreFarmRun` (`:1291+`) never reads
  `runConfig.spatial`, so NAV is unchanged. Result: same seed + same physics, different hash — the
  opposite of flag neutrality and a comparability break.
- **Exact fix:** pick one authority. (A) Make them live: in `grid-tick.ts#gridTickEnabled` and the
  zone commit paths, read `state.runConfig.spatial.gridEnabled`/`zonesEnabled` and gate on them;
  keep equal-to-default overrides hash-neutral because they resolve identically. (B) Refuse inert
  overrides: in `run-config.ts#resolveSpatialConfig`, throw a coded error for any value differing
  from `SPATIAL_DEFAULTS`, and remove the two booleans from the persisted/hashed `SpatialConfig`
  (derive them as always-true). Do not keep a hashed flag with no effect.

### F2 [High] `cellM` override is hashed and misreported but never reaches grid geometry

- **Where / live-caller chain:** `facade.ts#createRun` passes `config.spatial.cellM` into
  `src/farmbench/engine/scenario.ts#buildStartingState` at `facade.ts:190–195`; but
  `#buildStartingState` (`scenario.ts:540–750`) never reads `options.cellM` (grep: zero uses). It
  builds `baseField` (`:707–729`) with no `gridRef`, then calls
  `attachRealismZonesToField(baseField, openingZones, undefined, …)` at `:740–743` — a hardcoded
  `undefined` cell. `src/farmbench/engine/scenario.ts#attachRealismZonesToField` (`:414–436`)
  forwards it to `#buildGridRefForField` (`:507–535`), whose `input.cellM ?? 1` (`:513`) pins every
  opening field to 1 m. `applyGridTickToState` later reads `field.gridRef.cellM` (`:1601`), not
  the config. Provenance publishes the override instead: `src/farmbench/season/attempt.ts:421–423`
  and `src/farmbench/runner/results.ts:602` set `spatialCellM` from `runConfig.spatial.cellM`.
- **Why it is broken:** `resolveSpatialConfig({ cellM: 5 })` returns 5 and `#applyRunConfigToState`
  hashes it, but the field grid stays 1 m, NAV stays the same, and the manifest *claims* 5 m. The
  facade comment at `facade.ts:148–150` ("starting state must be built with the resolved spatial
  parameters") is false in source; `scenario.ts:493–497` correctly says the legacy selectors "no
  longer select anything". The prior audit marked `cellM` as "honored at run creation" — that
  claim is not true in this checkout (see *Resolved since prior audit*).
- **Exact fix:** replace the `undefined` at `scenario.ts:740–743` with `options.cellM`, and consume
  `options.cellM` in `#buildStartingState`; align the two comments. Then either make
  `gridTickEnabled`/zone paths honor the resulting geometry, or reject non-default `cellM`.
  Change `spatialCellM` in `season/attempt.ts:421–423` and `runner/results.ts:602` to read
  `field.gridRef.cellM` (the physical truth) so the artifact cannot misreport resolution.

### F3 [Medium] `livestockDetail` selection is accepted and silently ignored

- **Where / live-caller chain:** `src/farmbench/engine/run-config.ts#RunConfigSelection.livestockDetail:22`
  is forwarded by `facade.ts#createRun` (`:154–156`) and by
  `scripted.ts#ScriptedRunOptions.livestockDetail:133` (`:190–192`), but `#resolveRunConfig`
  hardcodes `livestock: { detail: 'individual' }` at `run-config.ts:235`. The validator
  `#resolveLivestockDetail` (`:128–140`) validates `herd|cohort|individual`, yet its only live
  caller is `src/farmbench/runner/results.ts:601` (provenance default), not run creation. The real
  consumer is live: `src/farmbench/engine/livestock.ts:546–547` reads
  `state.runConfig?.livestock?.detail ?? 'herd'` in the livestock tick.
- **Why it is broken:** an explicit `livestockDetail: 'herd'` changes nothing and is not disclosed
  (no `ignoredArgs`/notice), so the flag is neither live nor observable.
- **Exact fix:** in `resolveRunConfig`, use
  `livestock: { detail: resolveLivestockDetail(selection.livestockDetail) }` and document the
  `realism_v1` policy for non-default values (accept as fidelity or throw a coded rejection).

### F4 [Medium] Comparability/hash-neutrality is unenforced; `mixedRulesetRejection` is advisory-only

- **Where / live-caller chain:** `src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection`
  (`:138–149`) is the only ruleset leaderboard guard; its only callers are
  `tests/unit/runner/results.test.ts:192,196` — no engine/runner/leaderboard code invokes it.
  `src/farmbench/runner/rankability.ts#isRankable` ranks on outcomes/evidence, not hash chains.
  `src/farmbench/runner/results.ts#buildLeaderboard` checks provenance identity but never a replay
  hash equality between attempts sharing seed/catalog/config. No committed test drives
  `createRun({ spatial: SPATIAL_DEFAULTS })` against `createRun()` (test inventory:
  `tests/unit/w1-run-config-detail.test.ts:19–34`, `tests/unit/consequence-single-mode-determinism.test.ts:85–110`).
- **Why it is broken:** "hash comparability as a publication gate" (`lat.md/architecture.md#
  Rulesets and comparability`) is not enforced for this seam; hash drift from F1/F2 can pass
  ranking as long as NAV matches.
- **Exact fix:** wire `mixedRulesetRejection` into `buildLeaderboard`; add a validity-evidence
  section that replays two attempts with the same seed/catalog/config and compares their
  `stateHash` chains, including the implicit-vs-explicit-default spatial leg; add the two-run
  facade test at `--seed 1`.

### F5 [Low] The agent can read the config but is not told to

- **Where / live-caller chain:** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
  registers `get_run_config` (`:203–210`), `runConfigReport` (`:903–912`) returns `state.runConfig`,
  dispatch at `:1231–1232`. But `src/farmbench/engine/observe.ts#buildObservation` has no
  `runConfig`/spatial reference (grep: zero matches), and
  `src/farmbench/tools/input-schema-fallbacks.ts` has no spatial keys (grep: zero matches), so no
  tool can pass an override and no observation hint names `get_run_config`.
- **Why it is broken:** orientation depends on the agent already knowing the tool exists.
- **Exact fix:** add an enabling-tool hint in `buildObservation` (through
  `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`) or a narrow read-only
  `get_spatial_config` projection; document spatial override as an embedder-only option.

### F6 [Low] Documentation drift on config application

- **Where:** `lat.md/engine-support.md#Scenario and seed commitment` (line 49) claims "the facade
  applies config only when it is not the canonical standard selection, keeping default opening
  hashes frozen", while `facade.ts#createRun:196` calls `applyRunConfigToState` unconditionally.
  `lat.md/spatial-realism.md` line 5 says the gate `gridTickEnabled` "returns false for `standard`
  and otherwise requires a field carrying both a grid ref and zones"; source `grid-tick.ts#gridTickEnabled`
  has only the field-based condition (no `standard` branch).
- **Why it matters:** an agent relying on the docs to infer that flags are refused or that a
  `standard` mode exists will mis-model the run.
- **Exact fix:** update the two doc passages to match source: config is always applied (defaults
  are byte-identical because the values match), and grid ticking is unconditional in the single
  mode because every opening carries zones + a grid ref.

## Explicitly verified working

- **source-verified** `SPATIAL_DEFAULTS` is the constant consumed by run resolution
  (`run-config.ts:82–86,115–123`), not a duplicate.
- **source-verified** `resolveRunConfig` always stamps `rulesetId: 'realism_v1'`; no ruleset switch
  exists (`run-config.ts:20–50,233`).
- **source-verified** an explicit override *equal to* defaults resolves identically (Stage 3) and
  therefore hashes identically (Stage 4) — the neutrality guarantee holds for that single case.
- **source-verified** `CANONICAL_SYSTEM_ORDER` is frozen and `runTick`/`assertSameSystemSet` throw
  on added/dropped/out-of-order systems; no flag changes the system set (Stage 6).
- **source-verified** `get_run_config` exposes the resolved config to providers (Stage 1).
- **source-verified** NAV is independent of `runConfig.spatial`, so equal NAV cannot imply equal
  hash (Stage 7).

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) is treated as a historical lead. Re-verified
changes:

- **Resolved:** "no tool passes overrides and the agent cannot see the config" — `get_run_config`
  is now registered and provider-visible (`tools/registry/foundation.ts:203–210,903–912`). The
  *write/override* half is still runner-only; no public tool passes a spatial override.
- **Partly resolved:** "resolveLivestockDetail is called only by tests" — it now has a live caller
  in `runner/results.ts:601`. However `resolveRunConfig` still ignores `selection.livestockDetail`,
  so the explicit-selection defect (F3) is unchanged.
- **Not resolved:** F1 (`zonesEnabled`/`gridEnabled` hashed but inert) and F3/F4 are still present
  with the same symbols.
- **Corrected (not a fix):** the prior "What works" claim that `cellM` is honored at run creation
  (`facade.ts:192–195` → `buildStartingState`) is false in source: `scenario.ts#buildStartingState`
  ignores `options.cellM` (`:740–743`), so `cellM` is a third inert-but-hashed flag (F2).
- **Newly stated:** provenance `spatialCellM` is sourced from the override stamp, not the physical
  grid (`season/attempt.ts:421–423`, `runner/results.ts:602`), so the artifact can misreport
  resolution.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed test/doc artifact;
**runtime-probed** = none (no dispatcher probe and no tests were run, per explicit operator
instruction); **historical** = prior report in this folder, used only as a lead.
