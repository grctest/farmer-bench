# BEFORE / AFTER proposed import graph

## BEFORE (verified current graph)

Documented intent (`lat.md/architecture.md#Module layers`):
`catalog → engine → tools/runner → providers/season`, with persistence and
validity cross-cutting and "persistence below the engine so state writes never
import observation views."

Value-edge counts measured by the independent AST census (574 files):

```
catalog   -> core 7
engine    -> core 128, catalog 2                 (compliant: right-to-left)
tools     -> engine 561, runner 1, season 1, settings.ts 1, core 38, catalog 5
runner    -> engine 53, tools 8, persistence 2, core 15, catalog 4
providers -> runner 6, engine 5, core 4, tools 1, cli 1, settings.ts 1
season    -> runner 17, providers 6, engine 5, persistence 8, core 8,
             catalog 1, cli 1, validity 2, settings.ts 1
persistence -> engine 2 (1 value family), runner 2, core 5
settings.ts -> runner 3
validity  -> runner 11, engine 30, core 8, tools 2, providers 3, persistence 4
cli/*     -> engine 5, runner 9, persistence 10, season 3, providers 1, catalog 2
public/*  -> engine 82, runner 17, catalog 22, providers 8, season 6, tools 2
```

Anomalous upward edges (all pass `bun run arch` because it only inspects
`engine/**` and only five layer names):

```
settings.ts                     --VALUE--> runner/observability.ts   (:7-10)
settings.ts                     --VALUE--> runner/perturbation.ts    (:11-14)
settings.ts                     --VALUE--> runner/stance.ts          (:15)
tools/registry/foundation.ts    --VALUE--> runner/run-provenance.ts  (:62)
tools/registry/foundation.ts    --VALUE--> season/manifests.ts       (:63-66)
tools/registry/foundation.ts    --VALUE--> settings.ts               (:67)
providers/cli.ts                --VALUE--> cli/args.ts               (:2)
season/cli.ts                   --VALUE--> cli/args.ts               (:4-12)
persistence/run-manager.ts      --VALUE--> runner/results.ts         (:5-14)
persistence/run-manifest.ts     --VALUE--> runner/run-provenance.ts  (:11)
persistence/run-store.ts        --VALUE--> engine/clock.ts, engine/scoring.ts (:8-9)
validity/calibration.ts         --DYNAMIC--> runner/lifecycle-drivers.ts (:163)
```

Verifiable properties: engine→outer = 0; runtime SCCs = 0; orphans = 0.

## AFTER (proposed graph — not applied)

Shared primitives are lifted into leaves; owner modules re-export them so every
public name and barrel stays the same. Layer order becomes enforced in both
code and gates.

```
                         core/run-vocabulary.ts  (new leaf)
                          ^          ^          ^
                          |          |          |
              settings.ts |   runner/observability|perturbation|stance
                          |          |          |
                          +----------+----------+  (re-export from owners)

                         core/cli-args.ts       (new leaf)
                          ^          ^          ^
                          |          |          |
                   cli/args.ts  providers/cli.ts  season/cli.ts
                   (re-export)

           engine/provenance-shared.ts          (new leaf)
                          ^          ^
                          |          |
              runner/run-provenance.ts   tools/registry/foundation.ts
                          ^                    ^
                          |                    |
                 persistence/run-manifest.ts    |
                                                |
           persistence/season-manifest-read.ts   |
                          ^                    |
                          |                    |
              season/manifests.ts --------------+

           persistence/run-result-record.ts     (new leaf)
                          ^          ^
                          |          |
               runner/results.ts   persistence/run-manager.ts

           engine/clock-shared.ts / engine score-shape leaf
                          ^          ^
                          |          |
               engine/clock.ts   persistence/run-store.ts
```

Net changes:

| Family | Before | After (proposed) |
|---|---|---|
| `settings → runner` | 3 value edges | 0; both import `core/run-vocabulary.ts` |
| `tools → runner/season/settings` | 3 value edges | 0; tool imports engine/persistence leaves + injected `dataDir` |
| `providers/season → cli` | 2 value edges | 0; all import `core/cli-args.ts` |
| `persistence → runner/engine` | 4 value edges | 0; persistence imports leaves |
| Dynamic gate-blind edges | 1 (`validity/calibration.ts:163`) | still exists but now visible to the cycle gate |
| Gate enforcement | engine-only, 5 names | full direction table + dynamic-import SCC edges |

Invariants preserved in both graphs: engine→outer = 0, value SCCs = 0,
canonical system order unchanged, 1000 public exports unchanged, golden hashes
unchanged.
