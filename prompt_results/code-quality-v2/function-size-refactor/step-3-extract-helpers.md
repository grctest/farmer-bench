# Step 3 — Extract helpers (proposals only)

Every helper below is a **proposed** change. No source file was edited. "Before" is the current shape; "after" is the exact proposed structure. All helpers are module-private, named (not anonymous), and keep the current branch/return order and response key order. Do **not** add exceptions to `scripts/check-function-length.ts`.

## 3.0 Implementation status check — nothing extracted yet

A repo-wide grep for the 19 helper names proposed by the prior audit returned **0 occurrences** in `src/`:

```
validateBinPrep 0 / prepBin 0 / enterBin 0 / dryBatch 0 / aerateGrain 0 / moveGrain 0 /
estimateStorage 0 / resolveAgronomyInputs 0 / advanceOneField 0 / applyCropStressAndKillGates 0 /
commitZoneAdvance 0 / postBurstPipeRepairs 0 / applyGridTickAtAgronomyTail 0 /
resolveFoxRaid 0 / applyDairyLactationNight 0 / preflightInvocation 0 /
rejectWithIdempotency 0 / buildExternalitiesSlice 0 / buildWeatherSlice 0
```

So "findings were fixed" is **not** borne out in source: these remain proposals. The current largest functions are still single closures.

## 3.1 `storage.ts#invoke` (791 → target ≤ ~200 for the dispatcher)

**Before** — one 791-line arrow at `storage.ts:237-1027` containing five action branches (`:240`, `:382`, `:395`, `:629`, `:659`) and the default estimate tail through `:1026`.

**After** — thin dispatcher plus named helpers, same order:

```
invoke: (state, args, context) => {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'estimate';
  if (action === 'prep_bin')       return prepGrainBin(state, input, context);
  if (action === 'enter_bin')      return enterGrainBin(state, input);
  if (action === 'dry_batch' || action === 'dry') return dryGrainBatch(state, input, context);
  if (action === 'aerate')         return aerateStoredGrain(state, input, context);
  if (action === 'move')           return moveStoredGrain(state, input, context);
  return estimateGrainStorage(state, input, context);
}
```

Contracts:
- `prepGrainBin(state, input, context): ToolInvocationResult` — `:240-381`; keep `VALIDATION_ERROR` / `INSUFFICIENT_FUNDS` / `NO_OPERATOR` guard order, one `postLedgerEntry` debit/credit pair, and the `structures.map` that stamps `lastBinPrepYearIndex`.
- `enterGrainBin(state, input)` — `:382-394`.
- `dryGrainBatch(state, input, context)` — `:395-628`; keep `CAPACITY_EXCEEDED` reconciliation and ledger posting order.
- `aerateStoredGrain(state, input, context)` — `:629-658`; keep `aerateGrainLot` and fan-cost ledger.
- `moveStoredGrain(state, input, context)` — `:659-…`.
- `estimateGrainStorage(state, input, context)` — default through `:1026`; keep `estimateDrying`, `safeStorageMoisture`, `bushelStorageCapacityBu` reduce, `grainHandlingProfile` redirect, and the exact conditional spreads at `:1015` and `:1016-1024`.

## 3.2 `createPlantingWorkOrder` (785 → target ≤ ~250)

**Before** — validation, planning, and commit in one body `:189-973`.

**After**:
- `validatePlantingInputs(state, input, context): Result<{field, crop, isCoverCrop, trafficOverride}>` — `:189-249+`; same early-return codes and order.
- `derivePlantingPlan(state, field, crop, input): Plan` — `:250-371`; rotation/inoculum derivation, pure.
- `assemblePlantingCommit(state, plan, flagged): ToolInvocationResult` — `:372-973`; keep the transactional rule at `:372-373` and `:852` (rejected proposal must not leak `flagged`), ledger/notices order, and `// @lat:` at `:187` on the wrapper.

## 3.3 `createApiarySystem` (781; inner run 768)

**Before** — factory `:708-718`, `run` arrow `:719-1486`, per-colony physics and **three** draws at `:814`, `:883`, `:1220`.

**After**:
- `resolveApiaryTickInputs(state, context)` — `:719-…`; weather, contracts, spray order, `seamByColony` — no draws.
- `advanceOneColony(entry, deps, acc)` — per-colony helper containing the three draw sites **in their current positions**; explicit immutable draw-address object (see step 4).
- `assembleApiaryState(acc, state)` — final state/notices/ledger, `:… -1486`.
- Keep `name: 'apiary'` and the system's slot in `CANONICAL_SYSTEM_ORDER` untouched.

## 3.4 `runScriptedFarmYears` (773)

**Before** — setup, year/day loops, and reporting in one async body `:167-939`.

**After**:
- `createScriptedSession(seed, years, options, prelude)` — `:181-216`; keep `createRun`, `transformState`, `createSession`, `invoke` binding, and `prelude` order.
- `runScriptedYearLoop(session, rotation, options)` — `:255-879`; keep tool-call order exactly.
- `buildScriptedRunResult(session, run, seed, counters)` — `:880-939`; keep fold order, `scoreFarmRun` at `:907`, `stateHash` at `:908`, result key order at `:909-933`, and `Object.defineProperty(..., 'finalState', { enumerable: false })` at `:934-937`.

## 3.5 `sellLivestockProduct` (772)

**Before** — repeated lookup → validate → ledger → result per product family in `:190-961`, alongside existing outside switches `:76-105`, `:980-997`, `:997-1026`.

**After** — keep the preamble, replace the sequential conditional chain with a module-private ordered action table; move each branch body verbatim into named helpers (`sellEggs`, `sellMilk`, `sellWool`, `sellCarcass`, …). Preserve aliases and fallback order; do not change codes or `redirect` arrays. Add an exhaustive action-key type so a new product cannot be silently unhandled.

## 3.6 `buildObservationContext` (758)

**Before** — all slice derivations and assembly in `:909-1666`, starting with the fixed order at `:915-928`.

**After**:
- `buildExternalitiesSlice(state, clock, incidents, currentActiveEvents)` — `:929-…`; return a plain object with the same conditional spreads.
- `buildWeatherSlice(state, options, clock)` and the remaining slice builders, each returning plain objects.
- Wrapper assigns slices in the current source order; no new `sort()` without `compareCodeUnits`.

## 3.7 `activateOperationWorkOrder` (752)

Keep `:79-114` lookup/validation in the wrapper; extract `checkActivationCapacity`, `checkLabelAndFieldEdge`, `postActivationLedger` as named helpers; keep guard order and the `alreadyScheduled` early return at `:104-106`.

## 3.8 `createAgronomySystem` (744)

- `resolveAgronomyInputs(state, context)` — preamble.
- `advanceOneField(field, inputs)` — field work through `:1195`; keep `state.fields.map` order and `nextWorkOrderNumber` field-order threading.
- `commitZoneAdvance` / `postBurstPipeRepairs` — as deltas merged in the current order.
- **Do not extract the grid tail**: keep `applyGridTickToState` at `:1305-1309` as the last statement of `createAgronomySystem(...).run`, immediately after the inventory spread at `:1297-1298`; never call it from a per-field helper.

## 3.9 `advanceHerdForTick` (704)

Replace the `result` IIFE at `:521` with sequential named helpers returning bounded deltas merged in the order: fox raid, gestation/dystocia, husbandry, **dairy/lactation with the draw at `:625-636`**, thermal/density stress, rations/inventory. Keep `notices.push` and `postLedgerEntry` ordering. Existing `// @lat:` at `:490` stays on the exported wrapper.

## 3.10 `invokeToolCore` (648)

**Before** — six guard blocks, each repeating "build envelope → `session.idempotency.set(callId, result)` when `callId !== undefined` → return".

**After**:
```
preflightInvocation(session, name, args, callId, countRound):
  {kind:'reject'; result:ToolEnvelope} | {kind:'continue'; argsText; tool; rejectionRead}
```
It must evaluate, in order: round budget `:890-903`, JSON `:905-920`, byte limit `:921-934`, unknown tool with 3-strike lock `:936-964`, **external-labor gate `:967-979`**, dry-run `:980-…`. A single `rejectWithIdempotency(session, callId, code, data, opts)` centralizes the repeated tail. Keep the handler call, transcript, and bound-result tail in current order.

## 3.11 `runProviderDay` (660) and `openRunStore` (522)

Proposed only as follow-on candidates: split prompt construction, provider response handling, and state/ledger writes, keeping all provider-free verification. No concrete seam was verified in depth in this pass (see step 2.11); do not implement without a dedicated source read.

## 3.12 Naming and counting discipline

The gate counts from `node.getStart()`, so leading JSDoc is free but in-body comments consume headroom (F-10). Keep every extracted helper **named**, place rationale in leading JSDoc, and do not populate `EXCEPTIONS` or `FILE_EXCEPTIONS`.
