# Step 3 — Extract helpers (proposed, not applied)

All helpers below are **proposals**. They are module-private unless the module's existing barrel already exports a similar seam. Each keeps its phase's inputs explicit and returns either a value or a bounded delta; none captures a new mutable outer variable. The enclosing function becomes a short orchestrator with early returns in the current order.

## 3.1 `tools/registry/storage.ts#invoke` (791 → target < 400)

| Helper | Contract | Source span |
|---|---|---|
| `validateBinPrep(state, input)` | → `{ok:true; structure; baited; occupiedBu; emptyThresholdBu}` or `{ok:false; code; data}`; guard order unchanged | 238-319 |
| `prepBin(state, validated, context)` | → `ToolInvocationResult`; owns the one balanced ledger posting and structure stamp | 320-379 |
| `enterBin(state, input)` | → `ToolInvocationResult` | 380-392 |
| `dryBatch(state, input, context)` | → `ToolInvocationResult`; preserves `CAPACITY_EXCEEDED` reconciliation | 393-626 |
| `aerateGrain(state, input, context)` | → `ToolInvocationResult`; preserves `aerateGrainLot` call + fan-cost ledger | 627-656 |
| `moveGrain(state, input)` | → `ToolInvocationResult` | 657-~796 |
| `estimateStorage(state, input, context)` | → `ToolInvocationResult`; preserves response key order and `redirect` arrays | ~797-1024 |

Dispatcher shape (conceptual):

```ts
invoke: (state, args, context) => {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'estimate';
  if (action === 'prep_bin') {
    const validated = validateBinPrep(state, input);
    return validated.ok ? prepBin(state, validated, context) : validated.result;
  }
  if (action === 'enter_bin') return enterBin(state, input);
  if (action === 'dry_batch' || action === 'dry') return dryBatch(state, input, context);
  if (action === 'aerate') return aerateGrain(state, input, context);
  if (action === 'move') return moveGrain(state, input);
  return estimateStorage(state, input, context);
}
```

Do not return `undefined` on an unrecognized action — today it falls through to `estimate`. Keep every `throw new RangeError(...)` at the same validation point.

## 3.2 `engine/agronomy.ts#createAgronomySystem` (783 → target < 300 outer + small helpers)

| Helper | Contract | Source span |
|---|---|---|
| `resolveAgronomyInputs(state, context)` | → `{seed, climate, weather, drought, frost, effectiveHiveCount, pondFieldIds, notices, repairOrders, burstRepairs, nextWorkOrderNumber}` | 521-560 |
| `advanceOneField(inputs, field)` | → `{field, nextWorkOrderNumber}`; calls existing `settleFieldWeatherAndSoil` | 561-1195 |
| `applyCropStressAndKillGates(field, localWeather, flags)` | → `{quality, killed, notices}`; pure | 812-1084 |
| `commitZoneAdvance(fields, inputs)` | → `fields` with `advanceAllZones` applied | 1196-1227 |
| `postBurstPipeRepairs(burstRepairs, inputs)` | → `ledger` | 1228-1282 |
| `applyGridTickAtAgronomyTail(state, context, fields)` | wrapper around the existing tail call only | 1283-1296 |

`nextWorkOrderNumber` must be threaded through `state.fields.map` in source order (`:555`, `:584`, `:598`); do not pre-compute it in parallel.

## 3.3 `engine/livestock-tick.ts#advanceHerdForTick` (783 → target < 300 outer + small helpers)

Replace the `result` IIFE (`:516-1263`) with an ordered sequence of delta-returning helpers; keep the shared accumulators declared at `:511-515`.

| Helper | Contract | Source span |
|---|---|---|
| `resolveFoxRaid(herd, tick)` | → `{headAfterFox, notices}` | 517-552 |
| `resolveGestationAndDystocia(herd, tick, headAfterFox)` | → `{birthGain, calved, dystocia, notices}` | 553-617 |
| `applyHusbandryDiscipline(herd, tick, headAfterFox, calved)` | → `{head, healthPenalty, mortalityRate, notices}`; seeded draws stay inside | 562-593 |
| `applyDairyLactationNight(herd, tick, drawInputs)` | → `{production, ledger, notices}`; **one `uniform` at :643**, same address | 619-676 |
| `applyThermalAndDensityStress(herd, tick, current)` | → `{health, mortality, notices}` | 678-791 |
| `resolveRationsAndInventory(herd, tick, current)` | → `{fields, inventory, ledger}` | 792-~1000 |
| `finishHerdTick(herd, tick, deltas)` | → `HerdState` | ~1000-1263 |

Notices are appended in the current order (fox at `:533`/`:544`, discipline at `:584`, dystocia at `:605`, dairy at `:669`, …); ledger postings keep their sequence (`:464` is in the preceding helper, postings inside the IIFE stay relative to each other).

## 3.4 `engine/bees.ts#createApiarySystem` (774)

Use the seams named in `lat.md/livestock.md#Apiary`: `resolveApiaryInputs`, `advanceOneColony` (calls existing `updateColony`), `settleHoneyAndOversupply` (calls existing `resolveHoneyOversupply`), `commitApiaryNotices`. Per-colony iteration order and any seeded draws must remain in the original loop position.

## 3.5 `runner/dispatcher.ts#invokeToolCore` (570)

| Helper | Contract | Source span |
|---|---|---|
| `rejectWithIdempotency(session, callId, code, data, opts)` | → `ToolEnvelope`; records idempotency once then returns | repeated across guards |
| `preflightInvocation(session, name, args, callId, countRound)` | → `{kind:'reject', result}` or `{kind:'continue', argsText, tool, rejectionRead}` | 888-984 |
| `validateInvocation(...)` | → continuation or rejection; keep phase/domain gates | 985-… |
| `commitInvocation(...)` | → `ToolEnvelope`; handler call, transcript, bound result | …-1450 |

Guard order inside `preflightInvocation` is fixed: round budget → JSON serialization → arg bytes → unknown tool / `failureCounts` / 3-strike `LIMIT_REACHED` → `dry_run` support. The unknown-tool branch increments `session.failureCounts` at `:955` before returning `UNKNOWN_TOOL` at `:956-963`; this must not be swapped with the lock check.

## 3.6 Reporting cluster

- `observe-views.ts#buildObservationContext` (747): extract `buildExternalitiesSlice` (`:811-857`) and `buildWeatherSlice` (`:858-874`, including the `try/catch` around `dailyWeather` at `:860-866`). Keep assignments in order and preserve conditional spreads (`compoundFactor`, `campaignId`).
- `buildSalesObservationSlices` (519) and `buildObservationTail` (391): split at existing slice boundaries; never add `sort()` without `compareCodeUnits` (`src/farmbench/core/canonical.ts`).
- `observe.ts#buildObservation` (190): leave as-is; it is already a thin assembler.

## 3.7 Tool dispatchers and loops

| File:symbol | Proposed helpers | Source span |
|---|---|---|
| `registry-work-order-planting.ts#createPlantingWorkOrder` (765) | `validatePlantingArgs`, `bindPlantingResources`, `debitSeed`, `buildPlantingOrder`, `activateOrQueuePlanting` | 174-938 |
| `registry-work-order-activation.ts#activateOperationWorkOrder` (752) | `resolveOrder`, `bindResources`, `activateWithMachine`, `queueWithoutResources`, `buildActivationResult` | 60-811 |
| `registry-livestock-sales.ts#sellLivestockProduct` (751) | `resolveSpeciesAndHerd`, `checkSaleGates`, `settleProductSale`, `postSaleLedger`, `updateReputation` | 185-935 |
| `runner/scripted.ts#runScriptedFarmYears` (740) | `createScriptedContext` (179-249), `runScriptedYear`, `settleSaleAttempts`, `buildScriptedResult` | 165-904 |
| `providers/session.ts#runProviderDay` (649) | `discoverDayBudget` (318-334), `createTurnRecorder` (360-397), `runPhaseRound`, `finishProviderDay` | 313-961 |

For the three tool dispatchers, replace the long conditional chain with an ordered action table following the existing pattern in `lat.md/tool-plumbing.md#Livestock action tables`, keeping action aliases and fallback order intact.

## 3.8 What is deliberately NOT extracted

- `tick.ts#runTick` — the whole function is the ordering contract (`:91-93`).
- `facade.ts#endPhase` — cache key and expected-system derivation must stay adjacent (`:238-265`).
- `scoring.ts#scoreFarmRun` — the `shared` fold branch (`:654-662`) and both-bases return (`:667-675`) are deliberate.
- `agronomy.ts:1283-1296` grid tail — wrapper only; never moved into a per-field helper.
