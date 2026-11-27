# Validation evidence — raw transcripts

Companion to [step-6-validation.md](step-6-validation.md). These are actual terminal outputs captured during the read-only audit (transient `EIO` failures included verbatim). Nothing here was edited to make a command pass.

## E1 — Toolchain

```
$ bun --version
1.3.14

$ ls -la node_modules/.bin/bun
lrwxrwxrwx ... node_modules/.bin/bun -> ../bun/bin/bun.exe
```

## E2 — Canonical gate failures (70+ attempts)

```
$ bun run function-size
$ bun run scripts/check-function-length.ts
error: Cannot find package 'typescript' from '/workspace/farmer-bench/scripts/check-function-length.ts'
Bun v1.3.14 (Linux x64)
error: script "function-size" exited with code 1

$ bun run function-size
error: EIO reading "/workspace/farmer-bench/node_modules/typescript/lib/typescript.js"
Bun v1.3.14 (Linux x64)
error: script "function-size" exited with code 1

EIO: i/o error, open 'src/farmbench/validity'
    path: "src/farmbench/validity", syscall: "open", errno: -5, code: "EIO"
      at /workspace/farmer-bench/scripts/check-function-length.ts:11:47

EIO: i/o error, open 'src/farmbench/catalog/data/water'
    path: "src/farmbench/catalog/data/water", syscall: "open", errno: -5, code: "EIO"

$ stat node_modules/typescript/lib/typescript.js
Size: 9144216   regular file
```

## E3 — Successful AST-equivalent scan (gate rule, per-file retry)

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
669  src/farmbench/engine/livestock-tick.ts  <anonymous>  521-1189
660  src/farmbench/providers/session.ts  runProviderDay  325-984
648  src/farmbench/runner/dispatcher.ts  invokeToolCore  881-1528
620  src/farmbench/engine/agronomy.ts  <anonymous>  615-1234
602  src/farmbench/engine/crop-completion.ts  applyHarvestCompletion  740-1341
558  src/farmbench/tools/registry/markets-tool-sell-spot.ts  <anonymous>  113-670
556  src/farmbench/tools/registry/logistics.ts  <anonymous>  808-1363
547  src/farmbench/tools/registry/markets-specialty.ts  <anonymous>  748-1294
536  src/farmbench/engine/marketing-contracts.ts  settleDueForwardContracts  713-1248
532  src/farmbench/tools/registry/machinery.ts  <anonymous>  894-1425
522  src/farmbench/persistence/run-store.ts  openRunStore  284-805
519  src/farmbench/engine/observe-views.ts  buildSalesObservationSlices  310-828
509  src/farmbench/tools/livestock/registry-livestock-depth.ts  manageLivestockDepth  151-659
497  src/farmbench/engine/scheduler/index.ts  runScheduler  343-839
492  src/farmbench/engine/market-system.ts  createMarketSystem  123-614
484  src/farmbench/engine/market-system.ts  <anonymous>  129-612
464  src/farmbench/tools/registry-work-orders.ts  createFertilizerWorkOrder  422-885
457  src/farmbench/tools/registry/programs.ts  <anonymous>  221-677
453  src/farmbench/tools/registry/manure.ts  applyManure  175-627
451  src/farmbench/engine/labor-system.ts  createLaborSystem  569-1019
446  src/farmbench/engine/labor-system.ts  <anonymous>  572-1017
442  src/farmbench/tools/registry/market-channels.ts  <anonymous>  252-693
441  src/farmbench/engine/crop-zone-commit.ts  applyZoneDECommit  149-589
421  src/farmbench/engine/observe-views.ts  buildObservationTail  1668-2088
416  src/farmbench/tools/registry/scheduler.ts  <anonymous>  509-924
402  src/farmbench/engine/crop-operations.ts  applySprayWorkOrderCore  460-861
396  src/farmbench/tools/registry/machinery-configure.ts  <anonymous>  28-423
395  src/farmbench/engine/input-market.ts  placeInputOrder  487-881
389  src/farmbench/engine/bees.ts  <anonymous>  787-1175
386  src/farmbench/tools/registry/finance.ts  <anonymous>  1631-2016
OVER_800=0
GE_700=11
```

## E4 — Named target sizes

```
runTick                27 (src/farmbench/engine/tick.ts:80-106)
endPhase               57 (src/farmbench/engine/facade.ts:252-308)
scoreFarmRun           37 (src/farmbench/engine/scoring.ts:718-754)
buildObservation      224 (src/farmbench/engine/observe.ts:1179-1402)
invokeTool             23 (src/farmbench/runner/dispatcher.ts:798-820)
invokeToolCore        648 (src/farmbench/runner/dispatcher.ts:881-1528)
createStandardSystems  56 (src/farmbench/engine/systems.ts:157-212)
assertSameSystemSet    15 (src/farmbench/engine/tick.ts:113-127)
validateSystemOrder    20 (src/farmbench/engine/tick.ts:130-149)
```

## E5 — Golden / reference / aggregate

```
$ bun run golden
The following filters did not match any test files in --cwd="/workspace/farmer-bench":
 tests/golden
145 files were searched [96.00ms]
error: script "golden" exited with code 1

$ bun test ././tests/golden/noop-run.test.ts ././tests/golden/core.test.ts
error: EIO reading "/workspace/farmer-bench/tests/golden/noop-run.test.ts"
error: EIO reading "/workspace/farmer-bench/tests/golden/core.test.ts"
 0 pass
 2 fail
 2 errors
Ran 2 tests across 2 files. [21.00ms]

$ bun run reference:check   (60 attempts)
error: EIO reading "/workspace/farmer-bench/src/farmbench/engine/scoring.ts"
error: EIO reading "/workspace/farmer-bench/src/farmbench/engine/ecosystem-markets.ts"

$ bun run check
$ bun run scripts/check-file-length.ts
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench
    at /workspace/farmer-bench/scripts/check-file-length.ts:32:18

$ bun run types
/usr/bin/bash: /workspace/farmer-bench/node_modules/.bin/tsc: /usr/bin/env: bad interpreter: Input/output error
$ bun run lint
error: Script not found "lint"
$ bun run arch
PASS attempt 1 rc=0  (output: x86_64)
```

## E6 — Source-verified invariants

```
$ grep -n "uniform(" src/farmbench/engine/livestock-tick.ts src/farmbench/engine/bees.ts ...
src/farmbench/engine/livestock-tick.ts:625:        const draw = uniform(
src/farmbench/engine/bees.ts:814:          uniform(
src/farmbench/engine/bees.ts:883:          uniform(
src/farmbench/engine/bees.ts:1220:            uniform(

$ grep -n "action ===" src/farmbench/tools/registry/storage.ts
240: if (action === 'prep_bin') {
382: if (action === 'enter_bin') {
395: if (action === 'dry_batch' || action === 'dry') {
629: if (action === 'aerate') {
659: if (action === 'move') {

$ grep -n 'after the scheduler' src/farmbench/engine/agronomy.ts
1300:  // the tail of the Agronomy slot: after the scheduler system, before
```

## E7 — Prior-proposal implementation check

```
for n in validateBinPrep prepBin enterBin dryBatch aerateGrain moveGrain estimateStorage \
         resolveAgronomyInputs advanceOneField applyCropStressAndKillGates commitZoneAdvance \
         postBurstPipeRepairs applyGridTickAtAgronomyTail resolveFoxRaid \
         applyDairyLactationNight preflightInvocation rejectWithIdempotency \
         buildExternalitiesSlice buildWeatherSlice; do grep -rl -w "$n" src | wc -l; done
# every line: 0
```

## E8 — lat / git / tmp

```
$ lat check        -> lat: command not found
lat_check tool     -> Check failed
$ git status/log   -> fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
$ df -h /tmp       -> tmpfs 200M 200M 0 100% /tmp
```
