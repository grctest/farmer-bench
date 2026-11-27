# Step 2 — Classify edges

Each collected edge is classified as a **true layer violation**, a **runtime cycle**, or an **unwired module**. Classification is by reading source; no command output was used.

## Classification table

| ID | Edge | Class | Why |
|---|---|---|---|
| E-01/E-02/E-03 | `settings.ts:7-15` → `runner/{observability,perturbation,stance}.ts` | True layer violation (latent cycle seed) | `settings.ts` is a foundational root module consumed by CLI, tools, providers, season, and public barrels; it imports three runner **values**. No runner module imports `settings.ts` today (searched `src/farmbench/runner` — zero matches), so no active SCC, but a single reverse import would create one. |
| E-04 | `tools/registry/foundation.ts:73` → `runner/run-provenance.ts` | True layer violation | tools (rank 3) reaching a peer layer that the gate's own TODO names as upward; also invisible to the rank table because `tools` and `runner` share rank 3 (`scripts/check-architecture.ts:37-38`). |
| E-05 | `tools/registry/foundation.ts:74-77` → `season/manifests.ts` | True layer violation | tools (rank 3) → season (rank 4); strictly upward under both the doc (`lat.md/architecture.md:11`) and the rank table. |
| E-06 | `tools/registry/foundation.ts:78` → `settings.ts` | True layer violation / context bypass | A static tool entry array (`foundation.ts:859`) calls `loadSettings()` at `:644` instead of receiving `dataDir` through a registration context (`tools/registry.ts:36,189` only wires the array). |
| E-07/E-08 | `providers/cli.ts:2`, `season/cli.ts:4-12` → `cli/args.ts` | True layer violation | providers and season (rank 4) → cli (rank 5). The shared flag parser is documented as a CLI concern (`lat.md/cli-and-operations.md:11`), so its primitives live above their consumers. |
| E-09/E-10 | `persistence/run-manager.ts:5-14`, `run-manifest.ts:11` → `runner/*` | True layer violation (layer-level mutual dependency) | persistence is a cross-cutting leaf that "may consume from any layer" per `scripts/check-architecture.ts:6-8`, but the gate TODO names `persistence → runner/engine` as an edge to remove. `runner/results.ts:31,36` imports persistence values back, so the two layers depend on each other (no module-level SCC: different modules). |
| E-11a/E-11b | `persistence/run-store.ts:8-12` → `engine/clock.ts`, `engine/scoring.ts` | True layer violation | persistence → engine value imports; "persistence below the engine" (`lat.md/architecture.md:11`). The literal `observe` import the rule aims at is absent. |
| E-12 | `validity/calibration.ts:163` dynamic import → `runner/lifecycle-drivers.ts` | True layer violation, **now visible to the cycle gate** | Cross-cutting leaf → runner. In the prior audit this was a *gate-blind* dynamic edge; the current `scripts/check-import-cycles.ts:87-105` now records `import()` calls, so it is no longer invisible. No active SCC was found by reading. |

## Unwired modules

No new orphan was found. `scripts/check-orphan-modules.ts:14` now walks all five implementation layers (drift from the prior audit, which reported engine-only), with documented exemptions at `:26-30` (`runner/narrative.ts`, `season/pilot.ts`), `:65` (`state/`, `/index.ts`), and `:70` (`@intentional-dead|unwired`, e.g. `engine/equipment-acquisition.ts:1`). These are intentional and not findings.

## Drift discovered since the prior audit (cross-check only)

1. **Dynamic-import cycle edge fixed in the gate.** `scripts/check-import-cycles.ts:87-105` (`visitCall`) now recurses every source AST and adds value edges for `import()` and `require()`. E-12 is therefore no longer gate-blind.
2. **Orphan gate scope fixed.** `scripts/check-orphan-modules.ts:14` covers `engine, tools, runner, providers, season`; the prior report's "engine-only" claim no longer matches the tree.
3. **Unit test de-duplicated the rule.** `tests/unit/architecture.test.ts:3-9` imports `forbiddenSegmentsFor`/`isForbiddenImport` from the gate script instead of copying the regex; it still scans only the engine glob (`:15`).
4. **Gate table added but not enforced.** `check-architecture.ts:19-90` now contains `LAYER_ORDER`, `LAYER_RANKS`, `CROSS_CUTTING_LEAVES`, and `forbiddenSegmentsFor`, but `runGate` (`:114-135`) still scans engine files only. The TODO at `:13-17` was not removed.
5. **No source fix applied.** None of the proposed leaf modules exist (see `step-1-collect-violations.md`), and all 13 edges are present at current line numbers (which shifted, e.g. `foundation.ts` runner import was reported at `:62`, now `:73`).

## New gap the prior audit missed

The shared helper cannot classify the files that own most of the offending edges:

- `scripts/check-architecture.ts:62-75` `layerFor` matches only paths under a `LAYER_ORDER` directory. `persistence/`, `validity/`, and root files (`settings.ts`, `cli.ts`, `logging.ts`, `ops-surface.ts`, `index.ts`, `public-engine.ts`) return `undefined` (`:74`).
- `scripts/check-architecture.ts:84-90` then returns `[]` for those files (`:86`), and `isForbiddenImport` returns `false` (`:99-100`).

Consequence: simply "generalize the gate to the full table and scan every file" would still **not** catch E-01/E-02/E-03 (`settings.ts`), E-09/E-10/E-11 (`persistence/*`), or E-12 (`validity/*`). E-04 (`tools → runner`) is also invisible under the table because `tools` and `runner` share rank 3 (`:37-38`). Only E-05, E-07, and E-08 would be caught. This is finding **C-01** in `findings-and-fixes.md`.
