# Step 1 — Identify oversized functions

This step establishes what the size gate actually measures, lists every offender, and compares the current tree against the prior audit. All measurements are **read-only**; the canonical gate script was run repeatedly but failed on environment `EIO`, so an AST-equivalent scanner with per-file retry was used as the authoritative evidence.

## 1.1 Authoritative rule

`scripts/check-function-length.ts` (read in full):

| Line | Rule |
|---|---|
| `:1` | Header: "Function-length gate (CS-01). No exception ratchet: split functions instead." |
| `:5` | `const MAX_FUNCTION_LINES = 800;` |
| `:6` | `const EXCEPTIONS = new Map<string, number>();` — empty |
| `:9` | `const FILE_EXCEPTIONS = new Map<string, number>();` — empty |
| `:11` | `new Bun.Glob('src/**/*.ts').scanSync('.')` — `src/**/*.ts` only |
| `:21-26` | Visits `FunctionDeclaration`, `MethodDeclaration`, `FunctionExpression`, `ArrowFunction` |
| `:27-29` | `start`/`end` from `getStart()`/`getEnd()`; `length = end - start + 1`; **leading JSDoc excluded, in-body comments included** |
| `:34-36` | key `${file}:${name}`; `allowed = EXCEPTIONS.get(key) ?? FILE_EXCEPTIONS.get(file) ?? 800` |
| `:37-39` | any `length > allowed` is a violation; process exits 1 |

`package.json:15` chains `function-size` into `bun run check` between `file-size` and `types`, so a violation blocks the aggregate gate. `lat.md/testing.md#Architecture and size gates` and `lat.md/scripts-and-tooling.md#Verification scripts` confirm the script's role.

## 1.2 Gate execution result (blocked)

`bun run function-size` / `bun scripts/check-function-length.ts` were attempted **70+ times** with the absolute bun path. No run completed. Representative actual output:

```
$ bun run scripts/check-function-length.ts
error: EIO reading "/workspace/farmer-bench/node_modules/typescript/lib/typescript.js"
Bun v1.3.14 (Linux x64)
error: script "function-size" exited with code 1
```

```
EIO: i/o error, open 'src/farmbench/validity'
    path: "src/farmbench/validity", syscall: "open", errno: -5, code: "EIO"
      at /workspace/farmer-bench/scripts/check-function-length.ts:11:47
```

An earlier attempt failed with `error: Cannot find package 'typescript' from '.../check-function-length.ts'` even though `node_modules/typescript@6.0.3` is installed — another symptom of the flaky FS. **No repository state was changed to make the gate pass.**

## 1.3 AST-equivalent measurement (successful)

A temporary scanner in `/tmp/opencode/scan-fns.ts` reused the gate's exact AST rule, loading `typescript` from its absolute path and retrying each read. Successful output:

```
files=595 functions=9515
length  file  symbol  start-end
791  src/farmbench/tools/registry/storage.ts  <anonymous>  237-1027
785  src/farmbench/tools/registry-work-order-planting.ts  createPlantingWorkOrder  189-973
781  src/farmbench/engine/bees.ts  createApiarySystem  708-1488
773  src/farmbench/runner/scripted.ts  runScriptedFarmYears  167-939
772  src/farmbench/tools/livestock/registry-livestock-sales.ts  sellLivestockProduct  190-961
768  src/farmbench/engine/bees.ts  <anonymous>  719-1486
758  src/farmbench/engine/observe-views.ts  buildObservationContext  909-1666
752  src/farmbench/tools/registry-work-order-activation.ts  activateOperationWorkOrder  60-811
744  src/farmbench/engine/agronomy.ts  createAgronomySystem  569-1312
736  src/farmbench/engine/agronomy.ts  <anonymous>  575-1310
704  src/farmbench/engine/livestock-tick.ts  advanceHerdForTick  492-1195
OVER_800=0
GE_700=11
```

**Result: no function currently exceeds 800 lines. There is nothing to fix for the gate today.** The audit therefore ranks *maintainability risk*: the 11 functions at ≥700 all share one blocking gate, and the top three sit within 19 lines of it.

## 1.4 Named targets from the prompt (verified current sizes)

```
runTick                27 (src/farmbench/engine/tick.ts:80-106)
endPhase               57 (src/farmbench/engine/facade.ts:252-308)
scoreFarmRun           37 (src/farmbench/engine/scoring.ts:718-754)
buildObservation      224 (src/farmbench/engine/observe.ts:1179-1402)
invokeTool             23 (src/farmbench/runner/dispatcher.ts:798-820)
invokeToolCore        648 (src/farmbench/runner/dispatcher.ts:881-1528)
createStandardSystems  56 (src/farmbench/engine/systems.ts:157-212)
validateSystemOrder    20 (src/farmbench/engine/tick.ts:130-149)
assertSameSystemSet    15 (src/farmbench/engine/tick.ts:113-127)
```

The spec's section-4 list is a map of **constraints**, not the current pressure points: those orchestrators are already factored and small. `buildObservation` grew from 190 to 224 but is still far from 800.

## 1.5 Drift since the prior audit (fresh evidence)

Prior report (`code-quality/function-size-refactor/README.md`, 2026-11-23) recorded **574 files / 8,834 functions / max 791**. Current scan: **595 files / 9,515 functions / max 791**.

| Function | Prior | Current | Δ | Note |
|---|---:|---:|---:|---|
| `storage.ts#invoke` (`<anonymous>`) | 791 | 791 | 0 | branch lines shifted +2 (240/382/395/629/659 vs 238/380/393/627/657) |
| `createPlantingWorkOrder` | 765 | **785** | **+20** | now 2nd closest to gate (15-line headroom) |
| `createApiarySystem` | 774 | **781** | **+7** | 19-line headroom |
| `runScriptedFarmYears` | not listed | **773** | **new** | deterministic driver loop |
| `sellLivestockProduct` | 751 | **772** | **+21** | 28-line headroom |
| `buildObservationContext` | 747 | 758 | +11 | prior line range 791-1537 → now 909-1666 |
| `activateOperationWorkOrder` | 752 | 752 | 0 | unchanged |
| `createAgronomySystem` | 783 | 744 | −39 | shrank |
| `advanceHerdForTick` | 783 | 704 | −79 | shrank; RNG draw moved 643 → 625 |
| `invokeToolCore` | 570 | **648** | **+78** | largest growth; new guard at 967-979 |
| `buildObservation` | 190 | 224 | +34 | reporting pass grew |
| `runProviderDay` | not listed | **660** | **new** | provider day loop |
| `openRunStore` | not listed | 522 | new | persistence handler |

`GE_700` count is **11** now vs the prior report's "12" — consistent with `createAgronomySystem` and `advanceHerdForTick` shrinking while two new functions entered the band.

## 1.6 Conclusion for step 1

No *actual* offender exists, but the refactor loop still has work: three functions within 20 lines of a hard blocking gate, four functions that grew materially, and two newly large functions the prior audit never ranked. These become the targets of steps 2–5 and the ranked findings.
