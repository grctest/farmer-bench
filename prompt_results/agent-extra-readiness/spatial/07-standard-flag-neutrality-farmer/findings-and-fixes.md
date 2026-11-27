# Findings and fixes — standard-flag neutrality

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — High: explicit standard `cellM:1` changes `stateHash` with identical NAV

**File/symbol:** `src/farmbench/engine/run-config.ts#resolveSpatialConfig:144-161` honors `cellM:1` while forcing zones/grid off; `#isCanonicalStandardConfig:318-335` requires `config.spatial.cellM === 10` (`:328`); `src/farmbench/engine/facade.ts:101-105` treats `cellM !== 10` as explicit and `:158-163` stamps `runConfig` onto state; `#stateHash:397-398` hashes the stamp. Live-caller chain: `cli/commands/run.ts:268-270` → `resolveRunConfig:255` → `createRun:121-163` → `stateHash`.

**`--seed 1` probe:** implicit `09ca647bb41fbcf671229a7354e047f840e884fe3b3b52cbc787a3c84e720f26`; explicit `STANDARD_SPATIAL` identical; explicit standard `{cellM:1,zonesEnabled:true,gridEnabled:true}` → `b43dbf822cbb2fafe564a415fdfe6fb53b7a05e2452a908934a3b2d75b317e6c`. After 4 phases: `76e98f0c…` vs `9723033f…`. `gridTickEnabled=false`, no zones/grid on all three.

**Impact:** `lat.md/architecture.md#Rulesets and comparability:29` and `lat.md/design-decisions.md#Realism behind data presence:47-49` promise explicit standard stays bit-identical; a legal flag breaks that promise for hash while physics is untouched.

**Fix:** in `resolveSpatialConfig`, canonicalize `cellM` to 10 when `ruleset === 'standard'` (zones/grid already forced off), or relax `isCanonicalStandardConfig:328` to ignore `cellM` when the grid is disabled. Add a regression test asserting `stateHash(implicit) === stateHash(explicit cellM:1 standard)` across 4 phases.

---

## F2 — Medium: full standard spatial flags are not reachable through the public CLI

**File/symbol:** `src/farmbench/cli/commands/run.ts:62-69` registers only `--ruleset` and `--cellM`; `:268-270` passes `spatial = {cellM}` only. `STANDARD_SPATIAL`/`REALISM_SPATIAL` (`run-config.ts:62-80`) include `zonesEnabled`/`gridEnabled` but are programmatic-only. `src/farmbench/tools/input-schema-fallbacks.json` normalizes `zoneId`/`cellM` on work-order tools but exposes no run-config setter.

**Impact:** an agent cannot pass the exact flags the persona is told to compare; "explicit `STANDARD_SPATIAL`" exists only in the engine API. `lat.md/architecture.md#Rulesets and comparability:29` describes constants as consumed by run creation, but the public surface reaches only one of three fields.

**Fix:** add `--zones`/`--grid` flags (or `--spatial standard|realism`) to `cli/commands/run.ts` and a read-only `get_run_config` tool returning resolved `rulesetId`, `spatial`, `livestock.detail`, `difficulty`, `observability`.

---

## F3 — Medium: equal NAV cannot detect hash drift; no physics-only digest exists

**File/symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun:968-1014` prices state without `runConfig`; `facade.ts#stateHash:397-398` hashes the whole state including provenance. `[PROBE]` `terminal.total = 35181000` on all three runs while hashes differ.

**Impact:** "identical NAV" (F1 probe) is not evidence of comparability; no digest separates cosmetic provenance from physics. `lat.md/design-decisions.md#Comparability contracts:19-25` is enforced for system sets but not for hashes.

**Fix:** publish `physicsHash = canonicalHash(state without runConfig/provenance)` alongside `stateHash`; require both in the validity evidence bundle; alert when standard runs share NAV but differ in `stateHash`.

---

## F4 — Medium: `enforceLOD`/`lodBriefingWarning` are dead helpers; the warning that reaches notices bypasses them

**File/symbol:** `src/farmbench/engine/spatial/parallel/lod.ts#enforceLOD:69-80` has no caller anywhere in `src`, `scripts`, `tests`; `#lodBriefingWarning:57-59` is called only by `enforceLOD:75`. `src/farmbench/engine/spatial/grid-tick.ts:836-848` instead pushes a notice with `message: entry.lodWarning` (set from `decideLOD` at `:428`). `lat.md/spatial-internals.md#Level of detail:35-37` claims `lodBriefingWarning` surfaces downgrades to the agent.

**Impact:** a doc-named publication helper is a no-caller seam, though the warning itself does reach `state.notices` → `buildObservation` (`observe.ts:2450`). An audit that trusts the doc would count a warning that the helper never emits.

**Fix:** call `enforceLOD` from `ensureFieldGrid:392` and use its `briefingWarning` for the notice, or delete both helpers and update the doc. `decideLOD`/`estimateGridMB` themselves are live (`:392`, `:1043`) — do not remove those.

---

## F5 — Low: resolved ruleset/spatial config is absent from observation

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` has no `runConfig`/`spatial` section; `[PROBE]` the seed-1 observation includes notices and field data but no resolved flags. `src/farmbench/tools/registry.ts` has no `get_run_config` tool.

**Impact:** the persona cannot confirm "which ruleset/config am I in" before acting, so a hash-neutrality experiment cannot be preflighted; `lat.md/tool-domains.md#Registry groups` implies broader observability.

**Fix:** embed `runConfig: {rulesetId, spatial, livestockDetail, difficulty}` in `buildObservation` (omit entirely for canonical standard to preserve hashes) and register a read-only tool for it.

---

## F6 — Low: `computeDirtyChunks` (parallel codec) and `encodeFieldDelta` have no production callers

**File/symbol:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` is called only from `scripts/bench/parallel-bench.ts:198,201`; `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1186-1210` has no caller. The live persisted path instead uses `#encodeRecordFieldDelta:1217-1245` via `persistence/grid-snapshots.ts:73`. `decodeDelta` is live via `grid-tick.ts:1260`.

**Impact:** two doc-named helpers are advisory-only; `lat.md/spatial-internals.md#Delta encoding:41-45` names them as the replay path. Not directly a standard-flag defect, but relevant to "published helper with no caller" discipline.

**Fix:** call `encodeFieldDelta` from session snapshot capture or remove it and its doc mention; route `computeDirtyChunks` into `grid-tick` dirty detection or label it bench-only.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Explicit standard `cellM:1` forks `stateHash` with equal NAV |
| F2 | Medium | Public surface cannot pass `zonesEnabled`/`gridEnabled`; no config read tool |
| F3 | Medium | Equal NAV hides hash drift; no physics-only digest |
| F4 | Medium | `enforceLOD`/`lodBriefingWarning` have no live caller |
| F5 | Low | Resolved config absent from observation |
| F6 | Low | `computeDirtyChunks`/`encodeFieldDelta` are bench/advisory-only |

## Blocker

None. All probes ran with Bun 1.4.5; no source or doc file was modified.
