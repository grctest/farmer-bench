# Step 1 — Identify oversized functions

## What the gate actually measures

`scripts/check-function-length.ts` is the authoritative rule:

| Aspect | Value | Source |
|---|---|---|
| Limit | `MAX_FUNCTION_LINES = 800` | `scripts/check-function-length.ts:5` |
| Exceptions | `EXCEPTIONS = new Map()` (empty); `FILE_EXCEPTIONS = new Map()` (empty) | `:6`, `:9` |
| Nodes measured | `isFunctionDeclaration`, `isMethodDeclaration`, `isFunctionExpression`, `isArrowFunction` | `:21-26` |
| Length | `endLine - startLine + 1` from `node.getStart()` / `node.getEnd()` | `:27-29` |
| Key | `${file}:${name}`; unnamed functions collapse to `<anonymous>` | `:30-34` |
| Failure | Any violation prints and sets `process.exitCode = 1` | `:45-47` |

The script's own header says "No exception ratchet: split functions instead" (`:1`). It runs inside the aggregate `check` (`package.json:15`), so a single violation blocks CI. `lat.md/testing.md#Architecture and size gates` and `lat.md/scripts-and-tooling.md#Verification scripts` confirm the gate's role; neither documents a lower threshold.

## Gate result (baseline, before any refactor)

```
$ /workspace/.tools/bun run function-size
$ bun run scripts/check-function-length.ts
Function-length gate passed (574 files, 0 ratcheted exceptions).
EXIT=0
```

**There are no offending functions today.** The task's "every function flagged by the size gate" set is empty. The refactor loop therefore becomes a preventive audit: identify the functions with the least headroom and propose behavior-preserving extractions before the gate fails.

## Measurement method used for the audit

An inline Bun script recreated the gate's AST walk exactly (`ts.createSourceFile`, `ts.ScriptTarget.Latest`, `setParentNodes=true`, `forEachChild`), sorting by measured length:

```
functions total 8834 | >=700: 12 | >=720: 12 | >=750: 9 | >=780: 3 | >=791: 1 | >800: 0
```

## Near-threshold list (the real pressure points)

| Lines | File:symbol | Span | Headroom |
|---|---|---|---|
| 791 | `src/farmbench/tools/registry/storage.ts` — `invoke` arrow (`<anonymous>`) | 235-1025 | 9 |
| 783 | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | 514-1296 | 17 |
| 783 | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | 487-1269 | 17 |
| 775 | `src/farmbench/engine/agronomy.ts` — inner `run` arrow | 520-1294 | 25 |
| 774 | `src/farmbench/engine/bees.ts#createApiarySystem` | 724-1497 | 26 |
| 765 | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | 174-938 | 35 |
| 761 | `src/farmbench/engine/bees.ts` — inner arrow | 735-1495 | 39 |
| 752 | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | 60-811 | 48 |
| 751 | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | 185-935 | 49 |
| 748 | `src/farmbench/engine/livestock-tick.ts` — `result` IIFE | 516-1263 | 52 |
| 747 | `src/farmbench/engine/observe-views.ts#buildObservationContext` | 791-1537 | 53 |
| 740 | `src/farmbench/runner/scripted.ts#runScriptedFarmYears` | 165-904 | 60 |

Next tier (still worth noting): `providers/session.ts#runProviderDay` 649 (`:313-961`), `engine/crop-completion.ts#applyHarvestCompletion` 578 (`:747-1324`), `runner/dispatcher.ts#invokeToolCore` 570 (`:881-1450`), `engine/marketing-contracts.ts#settleDueForwardContracts` 533, `engine/observe-views.ts#buildSalesObservationSlices` 519, `persistence/run-store.ts#openRunStore` 516, `engine/market-system.ts#createMarketSystem` 491, `engine/observe-views.ts#buildObservationTail` 391.

Three files carry two ≥700-line functions each: `agronomy.ts`, `bees.ts`, `livestock-tick.ts`. Those files are the highest-value extraction targets because one refactor pass removes two near-threshold entries.

## Spec-named symbols versus reality

Section 4 of the prompt names orchestration/reporting/dispatch functions as the expected pressure points. Measured against the tree:

| Symbol named in spec | Measured lines | Span | Verdict |
|---|---|---|---|
| `engine/tick.ts#runTick` | 27 | 72-98 | Already minimal; fixed-order loop |
| `engine/facade.ts#endPhase` | 58 | 232-289 | Already factored (cache key, options, validation, tick) |
| `engine/scoring.ts#scoreFarmRun` | 36 | 641-676 | Already factored; both bases + shared fold |
| `engine/observe.ts#buildObservation` | 190 | 1066-1255 | Moderate; delegates to `observe-views.ts` |
| `runner/dispatcher.ts#invokeTool` | 23 | 803-825 | Thin wrapper |
| `runner/dispatcher.ts#invokeToolCore` | 570 | 881-1450 | **Genuine pressure point** |
| `tools/registry.ts` (registry assembler) | — | — | No single near-threshold function; pressure is in domain handlers |

Conclusion: the pressure has moved into per-tick physics, tool handlers, and view builders. See [step-2-map-responsibilities.md](step-2-map-responsibilities.md) and finding F-06 in [findings-and-fixes.md](findings-and-fixes.md).
