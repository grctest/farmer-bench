# Step 1 — Collect violations

The authoritative gates were run with the pinned Bun 1.3.14
(`/workspace/.tools/bun1314/bin/bun`, matching `package.json` `packageManager`).
All three pass, so there is no active gate failure to repair. An independent
TypeScript-AST census was then used to find edges the gates do not inspect.

## Gate output (verbatim)

```
$ bun run arch
$ bun run scripts/check-architecture.ts
Architecture boundaries passed (281 engine file(s)).

$ bun run cycles
$ bun run scripts/check-import-cycles.ts
No runtime import cycles found

$ bun run orphans
$ bun run scripts/check-orphan-modules.ts
Orphan-module check passed (281 engine files).

$ bun test tests/unit/architecture.test.ts
1 pass / 0 fail
```

## Independent AST census

A read-only script (written outside the repository, in `/tmp/opencode/`)
parsed all 574 `src/farmbench/**/*.ts` files with the repo's TypeScript compiler
and resolved every relative specifier to a file. Results:

| Check | Result |
|---|---|
| Value + type + dynamic engine→outer edges | **0** |
| Value-graph SCCs (including `import()` / `require()` edges) | **0** |
| Engine file count | 281 |
| Source files parsed | 574 |

Layer-to-layer value-edge counts of interest (src → dst):

```
tools->engine: 561        engine->core: 128       engine->catalog: 2
runner->engine: 53        runner->tools: 8        runner->persistence: 2
tools->runner: 1          tools->season: 1        tools->settings.ts: 1
persistence->engine: 2    persistence->runner: 2
providers->cli: 1         providers->runner: 6    providers->tools: 1
season->cli: 1            season->providers: 6    season->runner: 17
settings.ts->runner: 3    validity->runner: 11    validity->tools: 2
```

The complete cross-layer matrix, dynamic-import list, and leaf-module fan-in are
in [before-after-import-graph.md](before-after-import-graph.md).

## Offending import edges (not caught by the gates)

These are the edges where a lower/cross-cutting module imports a higher layer.
They are listed here as collected evidence; classification is in step 2.

| # | Edge | Type | Source |
|---|---|---|---|
| E-01 | `settings.ts` → `runner/observability.ts` | VALUE | `src/farmbench/settings.ts:7-10` |
| E-02 | `settings.ts` → `runner/perturbation.ts` | VALUE | `src/farmbench/settings.ts:11-14` |
| E-03 | `settings.ts` → `runner/stance.ts` | VALUE | `src/farmbench/settings.ts:15` |
| E-04 | `tools/registry/foundation.ts` → `runner/run-provenance.ts` | VALUE | `src/farmbench/tools/registry/foundation.ts:62` |
| E-05 | `tools/registry/foundation.ts` → `season/manifests.ts` | VALUE | `src/farmbench/tools/registry/foundation.ts:63-66` |
| E-06 | `tools/registry/foundation.ts` → `settings.ts` | VALUE | `src/farmbench/tools/registry/foundation.ts:67` |
| E-07 | `providers/cli.ts` → `cli/args.ts` | VALUE | `src/farmbench/providers/cli.ts:2` |
| E-08 | `season/cli.ts` → `cli/args.ts` | VALUE | `src/farmbench/season/cli.ts:4-12` |
| E-09 | `persistence/run-manager.ts` → `runner/results.ts` | VALUE | `src/farmbench/persistence/run-manager.ts:5-14` |
| E-10 | `persistence/run-manifest.ts` → `runner/run-provenance.ts` | VALUE | `src/farmbench/persistence/run-manifest.ts:11` |
| E-11 | `persistence/run-store.ts` → `engine/clock.ts`, `engine/scoring.ts` | VALUE | `src/farmbench/persistence/run-store.ts:8-9` |
| E-12 | `validity/calibration.ts` → `runner/lifecycle-drivers.ts` | DYNAMIC | `src/farmbench/validity/calibration.ts:163` |

## BEFORE import graph

See [before-after-import-graph.md](before-after-import-graph.md#before-verified-current-graph).
The sanctioned direction from `lat.md/architecture.md#Module layers` is
`catalog → engine → tools/runner → providers/season`; edges E-01…E-11 point
against that direction, and E-12 is an edge the cycle gate cannot see.
