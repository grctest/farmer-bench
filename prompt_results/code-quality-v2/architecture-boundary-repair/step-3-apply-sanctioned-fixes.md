# Step 3 — Apply the sanctioned fixes (PROPOSED ONLY — not applied)

Every change below is a **text proposal**. No source file was edited.

## 3.1 Leaf extraction: run vocabulary (`settings → runner`)

**Problem:** `settings.ts:7-15` value-imports `isObservabilityLevel`, `isPerturbationProfile`, `isStance`, and `STANCES` from three runner modules.

**Proposed new leaf:** `src/farmbench/core/run-vocabulary.ts` (dependency-free).

Move only the shared primitives:

| Symbol | Current owner (current lines) | Proposed new home |
|---|---|---|
| `STANCES`, `Stance`, `isStance` | `runner/stance.ts:10-22`, `:25`, `:33-35` | `core/run-vocabulary.ts` |
| `ObservabilityLevel`, `OBSERVABILITY_LEVELS`, `isObservabilityLevel` | `runner/observability.ts:19`, `:22-27`, `:56-60` | `core/run-vocabulary.ts` |
| `PerturbationProfileId`, `isPerturbationProfile` | `runner/perturbation.ts:12-17`, `:90-94` | `core/run-vocabulary.ts` |

Keep in the runner owners: `DEFAULT_STANCE`, `STANCE_DIRECTIVES`, `stancePromptLine` (`stance.ts:28,41-61,68-72`); `applyObservability`, `parseObservabilityLevel`, `observabilityReportKey`, `applyAgentObservability` (`observability.ts:63-70,185-277,339-459`); `PERTURBATION_PROFILES`, `PERTURBATION_PROFILE_IDS`, `perturbationProfile`, all transforms (`perturbation.ts:31-106,109-295`). Each owner re-exports the moved names so its existing consumers and barrels keep working.

**Before (`settings.ts:7-15`):**
```ts
import { isObservabilityLevel, type ObservabilityLevel } from './runner/observability.ts';
import { isPerturbationProfile, type PerturbationProfileId } from './runner/perturbation.ts';
import { isStance, STANCES, type Stance } from './runner/stance.ts';
```

**After (proposed):**
```ts
import {
  isObservabilityLevel, type ObservabilityLevel,
  isPerturbationProfile, type PerturbationProfileId,
  isStance, STANCES, type Stance,
} from './core/run-vocabulary.ts';
```

Behavior to preserve: the `STANCES.map(...Type.Literal)` schema at `settings.ts:35`, the guard calls at `:107`, `:179`, `:189`, and the defaults at `:316-318`. `FarmBenchSettings`/`ResolvedRunSettings` shapes (`settings.ts:55-72`, `:299-303`) must not change.

## 3.2 Leaf extraction: CLI flag primitives (`providers/season → cli`)

**Problem:** `providers/cli.ts:2` and `season/cli.ts:4-12` import the shared parser from `cli/args.ts` (a higher layer).

**Proposed new leaf:** `src/farmbench/core/cli-args.ts`. `cli/args.ts` (header `:1-9`, all primitives `:11-181`) becomes a re-export barrel.

**Before:** `providers/cli.ts:2` `from '../cli/args.ts'`; `season/cli.ts:12` `} from '../cli/args.ts';`.

**After (proposed):** both import from `../core/cli-args.ts`; `cli/args.ts` re-exports `CliFlagSpec`, `RepeatableCliFlagSpec`, `SwitchCliFlagSpec`, `parseCliOptions`, `stringFlag`, `intFlag`, `enumFlag`, `switchFlag`, `repeatableStringFlag`, `parseCliOptionsCollecting`.

Preserve the verbatim error strings asserted by CLI tests (noted in `cli/args.ts:7-8`, `:23-25`) and `@lat:` backlink at `cli/args.ts:20`.

## 3.3 Leaf extraction: provenance (`tools/persistence → runner`)

**Problem:** `tools/registry/foundation.ts:73` and `persistence/run-manifest.ts:11` import `runProvenanceFromState`.

**Proposed new leaf:** `src/farmbench/engine/provenance-shared.ts`. The function at `runner/run-provenance.ts:79-85` reads only `FarmState` and the optional seam key (`:63`, `:66-76`) plus `runProvenanceFromConfig` (`:48-60`); its imports are type-only (`:6-13`). It can move with the types sourced from `engine/state/types.ts` (and the new `core/run-vocabulary.ts` for `ObservabilityLevel`/`PerturbationProfileId` if those unions are consolidated). `runner/run-provenance.ts` re-exports the moved names.

**Before:** `foundation.ts:73`, `run-manifest.ts:11` → `runner/run-provenance.ts`.
**After (proposed):** both → `engine/provenance-shared.ts`. Preserve `@lat:` backlink at `runner/run-provenance.ts:24`.

## 3.4 Leaf extraction: season manifest path reader (`tools → season`)

**Problem:** `tools/registry/foundation.ts:74-77` imports `isSeasonManifestBundle` and `seasonManifestPath` from `season/manifests.ts` (current definitions at `season/manifests.ts:162-175` and `:312-335`).

**Proposed new leaf:** `src/farmbench/persistence/season-manifest-read.ts` holding the pure path builder and shape guard; `season/manifests.ts` re-exports them. Repoint `foundation.ts:74-77`. Keep the bundle shape and hashing (`season/manifests.ts:11-70,98-120`) in the season owner.

## 3.5 Context injection: `dataDir` instead of `loadSettings()` (`tools → settings`)

**Problem:** `foundation.ts:78` imports `loadSettings` and calls it at `:644` inside `invokeE2` (the E2 tool handler); `foundationToolEntries` is a static array (`:859`) wired at `tools/registry.ts:36,189`.

**Proposed fix:** add a narrow `dataDir: string` (or a read-only registration context carrying it) to the tool-registration inputs in `tools/registry.ts`, pass it from the CLI/config caller that already holds resolved settings, and consume `context.dataDir` in the E2 handler. Remove `import { loadSettings } from '../../settings.ts'` from a tool. Do **not** change tool names, aliases, or `foundationToolEntries` order.

## 3.6 Leaf extraction: persistence record/phase primitives (`persistence → runner/engine`)

**Problem:** `persistence/run-manager.ts:5-14` value-imports four record functions from `runner/results.ts`; `persistence/run-store.ts:8` imports `PHASES` from `engine/clock.ts` and `:9-12` imports `scoreFarmRun` from `engine/scoring.ts`.

**Proposed fixes:**

1. New leaf `src/farmbench/persistence/run-result-record.ts` owns `createRunResultRecord`, `createSealedRunResultRecord`, `writeRunResultRecord`, `asRunResultRecordView` and their schemas/types; `runner/results.ts` re-exports them. Repoint `run-manager.ts:5-14`. (`runner/results.ts:31,36` still imports persistence values, so this removes the mutual layer dependency without touching hash logic.)
2. Extract the `PHASES`/`Phase` tuple and pure clock helpers to engine leaf `src/farmbench/engine/clock-shared.ts`; `engine/clock.ts` re-exports. Repoint `run-store.ts:8`.
3. Extract only the score-shape helper needed by persistence to an engine leaf; keep `scoreFarmRun` and `SCORING_POLICY_HASH` in `engine/scoring.ts`. Repoint `run-store.ts:9-12`.

Preserve `RunStore` hash verification, persisted JSON shape, and `SCHEMA_VERSION` (`persistence/migrations.ts`).

## 3.7 Gate changes (only after 3.1-3.6 are applied)

1. **Enable the full layer table** in `scripts/check-architecture.ts:114-135`: scan all `src/farmbench/**/*.ts`, not just `engine/**` (`:115`); call `isForbiddenImport` per specifier as today (`:130-133`). Remove the TODO at `:13-17` once it is true.
2. **Fix classification (C-01):** extend `layerFor` (`:62-75`) so cross-cutting leaves (`persistence`, `validity`) and root files map to a rank. Concretely: classify `settings.ts`, `logging.ts`, `index.ts`, `public-engine.ts`, `ops-surface.ts`, `version.ts`, `cli.ts` explicitly; give `persistence`/`validity` a defined rank (or an explicit rule that they must not value-import from `engine`/`tools`/`runner`/`season`/`cli`). Without this, E-01-E-03 and E-09-E-12 remain invisible even after step 1.
3. **Resolve the tools/runner tie (M-03):** `LAYER_RANKS.tools === LAYER_RANKS.runner === 3` (`:37-38`) means `tools → runner` (E-04) can never be "upward" under the table. Decide explicitly: either forbid `tools → runner` in a dedicated rule, or record that the layer order permits it and rely on the E-04 leaf extraction only. The gate TODO currently calls it upward, so the dedicated rule is the consistent choice.
4. **Keep the cycle gate as-is where fixed:** `scripts/check-import-cycles.ts:87-105` already includes dynamic imports; do not reintroduce a statement-only walker.
5. **Extend the unit test scope:** `tests/unit/architecture.test.ts:15` still scans only the engine glob. After the gate is generalized, scan the same file set (reusing the shared helper already imported at `:3-9`) so the test cannot drift narrower than the gate.
6. Leave the orphan gate's documented exemptions (`check-orphan-modules.ts:26-30,65,70`) intact unless a module is actually deleted.

**Ordering:** land 3.1-3.6 first so the stronger gates start green; only then land 3.7. All of the above remains unimplemented in this audit.
