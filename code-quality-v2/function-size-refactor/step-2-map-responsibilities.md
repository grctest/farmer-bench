# Step 2 — Map responsibilities

Each pressure point is split into coherent phases below, marked **pure** (no state write, no draw) or **stateful** (mutates/returns new engine state, posts ledger, appends notices, or consumes an RNG draw). Phase boundaries come from the current source line numbers measured in step 1. This mapping is the seam inventory for step 3; no code was changed.

## 2.1 `src/farmbench/tools/registry/storage.ts#invoke` — 791 lines (237-1027)

Source-verified action branches: `prep_bin` `:240`, `enter_bin` `:382`, `dry_batch`/`dry` `:395`, `aerate` `:629`, `move` `:659`, default `estimate` through `:994-1026`.

| Phase | Lines | Nature |
|---|---|---|
| Input normalization / action switch | `:238-239` | pure |
| `prep_bin` structure lookup, funds/operator guards, debit/credit, `structures.map` stamp | `:240-381` | stateful (ledger + structures) |
| `enter_bin` lightweight state edit | `:382-394` | stateful, small |
| `dry_batch`/`dry` estimate, capacity reconciliation, `CAPACITY_EXCEEDED`, ledger | `:395-628` | stateful, RNG-free but catalog-driven |
| `aerate` → `aerateGrainLot`, fan-cost ledger | `:629-658` | stateful |
| `move` validation transfers | `:659-…` | stateful |
| Default `estimate`: `estimateDrying`, `safeStorageMoisture`, `bushelStorageCapacityBu` reduce, `grainHandlingProfile` redirect | `:… -1026` | mostly pure computation + response assembly |

The response at `:994-1026` preserves conditional spreads (`cropFuelGallonsRange`, `...(cropId.length > 0 ? {grainHandlingProfile} : {})`, `...(wetHoldingWindowRequested ? … : {})`); key presence is part of the published provider contract. Existing backlink: `storage.ts:225` → `[[tool-catalog#Tool catalog#Markets and logistics]]`.

## 2.2 `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` — 785 lines (189-973)

| Phase | Lines | Nature |
|---|---|---|
| Input + field/crop lookup and early-return validation (`UNKNOWN_FIELD`, `PRECONDITION_FAILED`, `UNKNOWN_CROP`, `UNSUPPORTED_CROP`, `UNPRICED_CROP`) | `:189-249+` | pure reads + early returns |
| Rotation / inoculum / field-history derivation (uses helper ending at `:185`) | `:250-371` | pure |
| Transactional planning; violations collected into `flagged` (comment at `:372-373`) | `:372-851` | pure computation over state snapshots |
| Commit: state/ledger/notices assembly; "a rejected proposal must not leak violation records" (`:852`) | `:852-973` | stateful |

Backlink: `planting.ts:187` → `[[tool-domains#Tool domains#Work-order tools]]`. Growth of +20 since the prior audit is concentrated in this body.

## 2.3 `src/farmbench/engine/bees.ts#createApiarySystem` — 781 lines (708-1488)

| Phase | Lines | Nature |
|---|---|---|
| Factory setup: `rules`, `nectarSeasonDays`, `winterPhaseCount` | `:708-716` | pure |
| `run` preamble: weather, rental contracts, nectar-season flag, spray order, `seamByColony` | `:719-…` | pure reads + draw-free setup |
| Per-colony loop: queen failure draw `:814` (`'queen_failure'`), spray-drift draw `:883` (`'spray_drift'`), siting/drift math, winter-loss draw `:1220` (`'winter_loss'`) | `:… -1240+` | **stateful + 3 RNG draws** |
| Apiary/state assembly, notices, ledger, final state | `:… -1486` | stateful |

Backlink: `bees.ts:275` → `[[livestock#Livestock and apiary#Apiary]]`. The three draw sites are the critical new finding (step 4).

## 2.4 `src/farmbench/runner/scripted.ts#runScriptedFarmYears` — 773 lines (167-939)

Source-verified milestones: `createRun` `:184`, `prelude` `:214-216`, year loop `:255`, day loop `:292`, result/reporting `:880-939`, non-enumerable `finalState` `:934-937`.

| Phase | Lines | Nature |
|---|---|---|
| Validate `years`, create run, optional `transformState`, create session, bind `invoke` | `:181-216` | stateful setup (no RNG draw here) |
| Crop rotation + machine/field setup | `:217-254` | pure/derived |
| Per-year and per-day driver loop (tool calls in fixed order) | `:255-879` | stateful; changes state via dispatcher |
| Reporting: lot counts, revenue folds, `scoreFarmRun`, `stateHash`, result object, hidden `finalState` | `:880-939` | pure folds + one hidden property definition |

Backlink: `scripted.ts:122` → `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]`. This is a deterministic regression driver, not an AI evaluation (`README.md:5`); extraction must keep tool-call order byte-for-byte.

## 2.5 `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` — 772 lines (190-961)

Product-kind switches at `:76-105`, species switch `:980-997`, alias switch `:997-1026` are already module-private helpers outside the function body. The body itself repeats lookup → product validation → ledger posting → result assembly for each product family. Backlink count in file: 1. This is a good action-table extraction target (same pattern the prior report recommended for work orders).

## 2.6 `src/farmbench/engine/observe-views.ts#buildObservationContext` — 758 lines (909-1666)

Fixed derivation order at the top (source-verified): `currentActiveEvents` `:915-918`, `environmentalQuality` `:919`, `verifiedCredits` `:920-922`, `campaign` `:923-925`, `compoundFactor` `:926-928`, `externalities` object with conditional spreads `:929-…`. The remainder builds further slices in source order into the observation returned to prompts/provenance. **No `@lat:` comment in this file** (grep count 0); its contract is reached via `lat.md/design-decisions.md#Hash order` and the observation spec. Slice order and conditional key presence are observable in prompt fingerprints.

## 2.7 `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` — 752 lines (60-811)

Phases: order lookup `:84-89`; machine/operator resolution and validation `:91-114`; status/idempotency guard `:104-106`; capacity, label, field-edge and machine checks `:115-…`; ledger/state/result assembly to `:811`. Backlink: `activation.ts:58` → `[[tool-plumbing#Tool plumbing#Work-order variants]]`.

## 2.8 `src/farmbench/engine/agronomy.ts#createAgronomySystem` — 744 lines (569-1312)

Phases: field loop and weather/soil settlement; stress/kill gates; zone commits; burst-pipe repair posting; **grid tail at `:1299-1309`** (comment states it runs at the tail of the Agronomy slot, after scheduler, before livestock, no-op for `standard`). The `run` arrow is `:575-1310` (736 lines) and a nested arrow `:615-1234` (620 lines) carries much of the per-field work. Two `@lat:` comments exist in the file.

## 2.9 `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` — 704 lines (492-1195)

Context destructuring `:496-520`; accumulator IIFE `result` at `:521`; fox raid, gestation/dystocia, husbandry, dairy/lactation with the **health draw at `:625-636`**, thermal/density stress, rations/inventory; state write-back at the end. Backlink: `livestock-tick.ts:490` → `[[livestock#Livestock and apiary#Herds]]`. This function shrank 79 lines since the prior audit but still holds a draw.

## 2.10 `src/farmbench/runner/dispatcher.ts#invokeToolCore` — 648 lines (881-1528)

Six ordered guard phases, each with its own idempotency tail:

1. round budget `:890-903`
2. JSON serializability `:905-920`
3. `MAX_ARGS_BYTES` `:921-934`
4. unknown tool + 3-strike lock `:936-964`
5. **external-labor gate `:967-979`** (new since prior audit)
6. `dry_run` support `:980-…`

Then tool invocation, transcript, and bound-result handling to `:1528`. Backlinks: 3 `@lat:` comments in the file; `simulation.md#Phase clock` cites `invokeToolCore`.

## 2.11 Newly surfaced: `src/farmbench/providers/session.ts#runProviderDay` — 660 lines (325-984)

Provider prompt/observation/response loop; read a bounded slice of the file for phase mapping. It is provider-adjacent, so any refactor must remain provider-free during verification. Backlinks: 3 `@lat:` comments; test `tests/unit/providers/session-day-loop.test.ts:29` → `[[unit-providers#Provider unit tests#provider session day loop]]`.

## 2.12 Pure vs stateful summary

- **Pure extraction candidates:** storage default-estimate computation, planting rotation/planning, scripted reporting folds, observation slice builders, product/species lookup switches.
- **Stateful extraction candidates (must keep order):** storage ledger branches, bees per-colony loop (3 draws), livestock per-herd IIFE (1 draw), agronomy grid tail, dispatcher guards with idempotency recording, scripted tool-call loop.

`lat.md/design-decisions.md#Immutable state` and `#Hash order` require state spreads into new objects and fixed ordering for anything reaching a hash; helpers must respect both.
