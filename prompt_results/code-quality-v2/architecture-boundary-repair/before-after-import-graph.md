# BEFORE / AFTER import graph (derived by reading imports)

## BEFORE — verified current graph

Documented intent (`lat.md/architecture.md:11`): `catalog → engine → tools/runner → providers/season`, with persistence and validity cross-cutting and "persistence below the engine so state writes never import observation views." The gate's rule table is at `scripts/check-architecture.ts:19-45`; the gate itself only scans engine files (`:115`).

Value edges relevant to the boundary (all read from current source):

```
settings.ts                 ──VALUE──▶ runner/observability.ts      settings.ts:7-10   (use :179)
settings.ts                 ──VALUE──▶ runner/perturbation.ts       settings.ts:11-14  (use :189)
settings.ts                 ──VALUE──▶ runner/stance.ts             settings.ts:15     (uses :35,:107)

tools/registry/foundation.ts──VALUE──▶ runner/run-provenance.ts     foundation.ts:73   (use :590)
tools/registry/foundation.ts──VALUE──▶ season/manifests.ts          foundation.ts:74-77(uses :644,:651)
tools/registry/foundation.ts──VALUE──▶ settings.ts                  foundation.ts:78   (call :644)

providers/cli.ts            ──VALUE──▶ cli/args.ts                  providers/cli.ts:2
season/cli.ts               ──VALUE──▶ cli/args.ts                  season/cli.ts:4-12

persistence/run-manager.ts  ──VALUE──▶ runner/results.ts            run-manager.ts:5-14
persistence/run-manifest.ts ──VALUE──▶ runner/run-provenance.ts     run-manifest.ts:11
persistence/run-store.ts    ──VALUE──▶ engine/clock.ts              run-store.ts:8
persistence/run-store.ts    ──VALUE──▶ engine/scoring.ts            run-store.ts:9-12

validity/calibration.ts     ──DYNAMIC─▶ runner/lifecycle-drivers.ts calibration.ts:163
```

Reverse / peer edges (read, mostly permitted):

```
runner/results.ts           ──VALUE──▶ persistence/atomic-write.ts, persistence/run-directory.ts   results.ts:31,36
runner/dispatcher.ts        ──VALUE──▶ tools/registry.ts, registry-types.ts, tool-codes.ts          dispatcher.ts:61,68,77
season/{manifests,attempt,reports,cli,orchestration}.ts ──VALUE──▶ persistence/*, providers/*, validity/*
cli.ts                      ──DYNAMIC─▶ providers/cli.ts, season/cli.ts                            cli.ts:194,198,202
engine/**                   ─────────▶ tools/providers/runner/observe/persistence/season/validity/cli : NONE (comments only)
```

Verified properties: no engine→outer import; no side-effect-only imports in `src/farmbench`; no runner→`settings.ts` edge (so the `settings ↔ runner` cycle is latent, not active); the `LivestockHerdTickContext` seam is intact (`engine/livestock-tick.ts:123,150,980`; owner supplies at `engine/livestock.ts:27,494`, with a type-only back-import at `livestock-tick.ts:39`).

## AFTER — proposed graph (NOT applied)

Shared primitives move into leaves; original owners re-export them so every public name and barrel stays the same.

```
                         core/run-vocabulary.ts          (new leaf)
                          ^        ^         ^
                          |        |         |
              settings.ts | runner/observability.ts | runner/perturbation.ts | runner/stance.ts
                          +--------+---------+  (re-export moved names from owners)

                         core/cli-args.ts               (new leaf)
                          ^          ^          ^
                          |          |          |
                   cli/args.ts   providers/cli.ts  season/cli.ts
                   (barrel re-export)

                    engine/provenance-shared.ts        (new leaf)
                          ^          ^          ^
                          |          |          |
          runner/run-provenance.ts (re-export)  tools/registry/foundation.ts  persistence/run-manifest.ts

              persistence/season-manifest-read.ts      (new leaf)
                          ^          ^
                          |          |
              season/manifests.ts (re-export)  tools/registry/foundation.ts

              persistence/run-result-record.ts         (new leaf)
                          ^          ^
                          |          |
              runner/results.ts (re-export)  persistence/run-manager.ts

              engine/clock-shared.ts / engine score-shape leaf (new leaves)
                          ^          ^
                          |          |
              engine/clock.ts, engine/scoring.ts (re-export)  persistence/run-store.ts

              tools/registry.foundation E2 handler  ──receives dataDir via tool registration context──
                                                       (no tools → settings import)
```

Net changes (proposed):

| Family | Before | After |
|---|---|---|
| `settings → runner` | 3 value edges (`settings.ts:7-15`) | 0; settings and runner owners both import `core/run-vocabulary.ts` |
| `tools → runner/season/settings` | 3 value edges (`foundation.ts:73-78`) | 0; tool imports engine/persistence leaves, `dataDir` injected |
| `providers/season → cli` | 2 value edges (`providers/cli.ts:2`, `season/cli.ts:4-12`) | 0; all import `core/cli-args.ts` |
| `persistence → runner/engine` | 4 value edges (`run-manager.ts:5-14`, `run-manifest.ts:11`, `run-store.ts:8-12`) | 0; persistence imports leaves |
| `validity → runner` (dynamic) | 1 (`calibration.ts:163`) | still a runner dependency but now visible and edgeable to a leaf; no SCC |
| Gate enforcement | engine-only, engine segment list (`check-architecture.ts:115,50-59`) | full direction table after proposal 3.7, including cross-cutting/root classification |

## Invariants preserved in both graphs

- Engine→outer edge count = 0.
- No runtime SCC (the context-injection seam at `livestock-tick.ts:123` remains the only injected back-dependency).
- Canonical system order, tool order (`foundation.ts:859`, `registry.ts:189`), public export sets (`public/engine.ts:159,174`; `public/ops-runner.ts:154,213`), and hash/serialization shapes unchanged.
- New leaves are dependency-free or import only lower layers (no reverse imports, no dynamic imports used to hide a cycle).
