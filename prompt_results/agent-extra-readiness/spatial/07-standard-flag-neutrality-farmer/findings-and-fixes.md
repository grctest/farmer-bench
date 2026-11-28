# Findings and fixes — standard-flag neutrality

Severity order: Medium → Low. The stale High finding is fixed and listed at the end. Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — Medium: full standard spatial flags and the resolved config are not reachable through the public surface

**File/symbol:** `src/farmbench/cli/commands/run.ts:60-69` registers only `--ruleset` and `--cellM`; `:268-270` passes `spatial = {cellM}` only. `STANDARD_SPATIAL`/`REALISM_SPATIAL` (`src/farmbench/engine/run-config.ts:62-80`) include `zonesEnabled`/`gridEnabled`, but those are programmatic-only. `src/farmbench/tools/input-schema-fallbacks.json` normalizes `zoneId`/`cellM` on work-order tools but exposes no run-config setter, and `src/farmbench/tools/registry.ts` has no `get_run_config`. `[SOURCE]`

**Impact:** the persona cannot pass the exact flags it is told to compare, nor confirm "which ruleset/config am I in" before acting. `lat.md/architecture.md#Rulesets and comparability` describes these constants as consumed by run creation — `resolveSpatialConfig` does consume them (`run-config.ts:148`) — but the public CLI reaches only one of three fields.

**Fix:** add `--zones`/`--grid` (or `--spatial standard|realism`) to `cli/commands/run.ts` and a read-only `get_run_config` tool returning `{rulesetId, spatial, livestockDetail, difficulty, observability}`.

---

## F2 — Medium: equal NAV cannot detect hash drift; no physics-only digest exists

**File/symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun:968-1014` prices state without `runConfig`; `src/farmbench/engine/facade.ts#stateHash:398-399` hashes the whole state including `runConfig` provenance. `[SOURCE]` The stale probe's `terminal.total = 35181000` on all three standard variants while hashes differed is no longer reproducible because the hash drift was fixed, but the structural gap remains.

**Impact:** a future non-physics provenance change would fork `stateHash` without changing NAV, and no digest separates cosmetic provenance from physics. `lat.md/design-decisions.md#Comparability contracts` is enforced for system sets but not for hashes.

**Fix:** publish `physicsHash = canonicalHash(state without runConfig/provenance)` next to `stateHash`, require both in the validity evidence bundle, and alert when standard runs share NAV but differ in `stateHash`.

---

## F3 — Medium: `enforceLOD` / `lodBriefingWarning` are dead helpers

**File/symbol:** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57-59` is called only by `#enforceLOD:75`; `enforceLOD:69-80` has no caller in `src/`, `scripts/`, or `tests/` (only `tests/unit/parallel-rollup-cache.test.ts:118-133` and stale probe scripts under other prompt_results folders). `[SOURCE][ARTIFACT]` The live path is `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:392-397` → `lodWarning: decision.warning` (`:428`) → `applyGridTickToState:836-848` pushing a `GRID_LOD_DOWNGRADE` notice with `message: entry.lodWarning`. `lat.md/spatial-internals.md#Level of detail:35-37` names `lodBriefingWarning` as the surfacing helper.

**Impact:** a doc-named publication helper is a no-caller seam, though the warning itself does reach `state.notices`. An auditor trusting the doc would count a warning the helper never emits.

**Fix:** call `enforceLOD` from `ensureFieldGrid:392` and use `{briefingWarning, mustWarn}` to build the notice, or delete both helpers and correct the doc. `decideLOD`/`estimateGridMB` are live and must stay.

---

## F4 — Low: resolved ruleset/spatial config is absent from observation

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` has no `runConfig`/`spatial` section; its only ruleset read is `strict: state.runConfig?.rulesetId === 'realism_v1'` at `:371`. `[SOURCE]` The seed-1 observation contains notices and field data but no resolved flags; no read tool publishes them.

**Impact:** the agent cannot preflight a hash-neutrality experiment from its briefing. `lat.md/tool-domains.md` implies broader observability than the tool surface provides.

**Fix:** embed `runConfig: {rulesetId, spatial, livestockDetail, difficulty}` in `buildObservation` (omit for canonical standard to preserve hashes) and register a read-only tool for it.

---

## F5 — Low: `computeDirtyChunks` and `encodeFieldDelta` are bench/test-only

**File/symbol:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` is called only by `scripts/bench/parallel-bench.ts:198,201` and `tests/unit/parallel-determinism.test.ts:91`. `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1186-1210` is called only by tests (`grid-tick-wiring.test.ts:430`, `p1-spatial-realism.test.ts:220`); the live persisted path uses `#encodeRecordFieldDelta:1217-1245` via `src/farmbench/persistence/grid-snapshots.ts:73`. `[SOURCE][ARTIFACT]`

**Impact:** two doc-named replay helpers are advisory-only. Not a standard-flag defect, but another instance of the "published helper with no caller" discipline the prompt asks about.

**Fix:** call `encodeFieldDelta` from `runner/session-commit.ts#snapshotSessionGrid` (replacing the full-record wrapper) or remove it and its doc mention; relabel `computeDirtyChunks` as a bench codec helper.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | CLI cannot pass `zonesEnabled`/`gridEnabled`; no config read tool |
| F2 | Medium | Equal NAV has no physics-only digest to detect future hash drift |
| F3 | Medium | `enforceLOD`/`lodBriefingWarning` have no live caller |
| F4 | Low | Resolved config absent from observation |
| F5 | Low | `computeDirtyChunks`/`encodeFieldDelta` are bench/test-only |

## Resolved since the stale audit (do not re-report as open)

1. **FIXED (High → none)** — explicit standard `cellM:1` no longer changes `stateHash`. `run-config.ts#resolveSpatialConfig:153-159` returns `STANDARD_SPATIAL.cellM` for `standard` regardless of override (`commit d65e9624`). `[RUNTIME]` seed-1 hashes: implicit `09ca647bb41fbcf6…`, explicit `STANDARD_SPATIAL` identical, explicit `{cellM:1,zonesEnabled:true,gridEnabled:true}` identical; after 4 `endPhase` calls all `76e98f0c7d94827…`.
2. **PASS (re-verified)** — `parseRulesetId:98-103` rejects unknown rulesets (`--ruleset must be one of standard, realism_v1.`) and resolves `standard` to the canonical config. `[RUNTIME]`
3. **PASS (re-verified)** — `gridTickEnabled` returns false for `standard` (`grid-tick.ts:287-292`); no rasters or zone physics enter a standard tick. `[SOURCE]`
4. **PASS (re-verified)** — `CANONICAL_SYSTEM_ORDER` is the 16-slot fixed order and `runTick:87-90` calls `assertSameSystemSet` when an expected set is supplied. `[SOURCE][RUNTIME]`

## Blocker

None. All probes ran with Bun 1.4.5; no source, test, config, doc, golden artifact, or folder outside this output folder was modified.
