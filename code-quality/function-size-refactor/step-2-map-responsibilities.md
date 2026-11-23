# Step 2 — Map responsibilities

Each near-threshold body was split into coherent phases and labelled pure (no state/ledger/RNG writes) or stateful (mutates state, posts ledger entries, appends notices, or draws RNG). The phase boundaries below are the proposed extraction seams; line numbers are from the current tree.

## `tools/registry/storage.ts#invoke` (791 lines, 235-1025)

A tool-definition arrow that dispatches on `stringArg(input, 'action') || 'estimate'` (`:237`).

| Span | Phase | Character |
|---|---|---|
| 235-237 | Argument normalization, default action | pure |
| 238-319 | `prep_bin` validation (structure exists, capacity unit, empty-ish, `baited` type, funds, owner hours) | pure reads + early returns |
| 320-379 | `prep_bin` ledger posting + `structures.map` stamp | stateful |
| 380-392 | `enter_bin` | stateful |
| 393-626 | `dry_batch`/`dry` capacity, moisture, grade, ledger, reconciliation | stateful |
| 627-656 | `aerate` → `aerateGrainLot` + fan cost | stateful |
| 657-~796 | `move` and related inventory transitions | stateful |
| ~797-1024 | Default `estimate` branch: profile lookup, `estimateDrying`, capacity reduce, safe flags, response | mostly pure reads + reporting |

Recipe-style detail for the `prep_bin` branch confirms the validation/mutation split: structure lookup (`:239-252`), capacity-unit check (`:253-262`), finite-capacity guard (`:263-265`), occupancy threshold (`:266-285`), `baited` type guard (`:286-293`), cash check (`:294-303`), owner-hours check (`:304-319`), then a single balanced `postLedgerEntry` (`:320-336`) and state spread (`:337-379`).

## `engine/agronomy.ts#createAgronomySystem` (783 lines, 514-1296)

| Span | Phase | Character |
|---|---|---|
| 514-520 | Factory + `run` signature | pure |
| 521-560 | Resolve seed, climate/weather, events, pollination, accumulator arrays, pond ids | pure reads |
| 561-1195 | `state.fields.map` per-field physics | stateful (accumulators) |
| 585-597 | `settleFieldWeatherAndSoil` (already extracted) | stateful |
| 599-622 | GDD + pollination factor | pure |
| 623-811 | Stand lifecycle, amendments, soil/tillage effects | mixed |
| 812-964 | Four previously-neutral stress channels | pure computation |
| 965-1084 | Kill gates: frost, drown-out, winter-kill, drought-kill, heat-kill, hail swath | pure classification |
| 1085-1195 | Build field result object | pure |
| 1196-1227 | `advancedFields.map` → `advanceAllZones` | stateful |
| 1228-1282 | Burst-pipe repair ledger postings | stateful |
| 1283-1296 | B-grid tick at agronomy tail | stateful, **order-critical** |

The existing comment at `:528-529` ("Single regime resolution shared by every subsystem — identical inputs, identical weather") is the seed for the `resolveAgronomyInputs` helper: compute once, pass down.

## `engine/livestock-tick.ts#advanceHerdForTick` (783 lines, 487-1269)

| Span | Phase | Character |
|---|---|---|
| 487-515 | Destructure tick context; mutable `fields`, `inventory`, `ledger`, `detailGenetics`, shared `notices` | stateful |
| 516-1263 | `result` IIFE — the entire herd simulation | mixed |
| 517-520 | Species lookup / throw | pure |
| 521-552 | Fox raid + predator-proofed notices | stateful (notices, head) |
| 553-617 | Gestation, birth gain, husbandry discipline, dystocia | mixed; seeded draws |
| 619-676 | Dairy lactation, mastitis/SCC, dry-off; `uniform` at `:643` | **RNG + stateful** |
| 678-791 | Heat/cold stress, density pressure, respiratory disease, mastitis mortality | mixed |
| 792-~1000 | Animal units, winter ration switch, stored-feed debit | stateful (inventory) |
| ~1000-1263 | Remaining production, ledger postings, result assembly | stateful |
| 1264-1269 | Write shared accumulators back to context | stateful |

The function is a long sequence of independent phase computations that all funnel into the same `notices`, `ledger`, and `inventory` accumulators — ideal for delta-returning helpers merged in a fixed order.

## `engine/bees.ts#createApiarySystem` (774 lines, 724-1497)

Outer factory (`:724-735`) and a 761-line inner `run` arrow (`:735-1495`) covering seed/weather resolution, per-colony foraging/pollination, honey/oversupply settlement, contract updates, notices, and result assembly. `lat.md/livestock.md#Apiary` names the stable seams: `updateColony`, `pollinationFactor`, `effectiveHives`, `resolveHoneyOversupply`. Extraction should follow per-colony and per-settlement boundaries.

## `runner/dispatcher.ts#invokeToolCore` (570 lines, 881-1450)

| Span | Phase | Character |
|---|---|---|
| 888-903 | Round-budget guard (exempt `end_phase`/`end_day`) | stateful (idempotency) |
| 905-920 | JSON-serializability guard | stateful |
| 921-934 | `MAX_ARGS_BYTES` guard | stateful |
| 936-964 | Tool lookup, unknown-tool count, 3-strike lock | stateful |
| 966-984 | `dry_run` support guard | stateful |
| 985-… | Schema validation, domain/bankruptcy gates | stateful |
| …-1450 | Handler invocation, batch/transcript recording, result bounding, idempotency commit | stateful |

Every guard repeats `rejectedToolEnvelope(...)` → `session.idempotency.set(callId, result)` → `return result`; that repeated tail is the extraction target.

## `engine/observe-views.ts` reporting cluster

`buildObservationContext` (747, 791-1537) builds fixed slices in order: active events (`:797-800`), environmental quality (`:801`), verified credits (`:802-804`), campaign/compound factor (`:805-810`), externalities (`:811-857`), guarded `dailyWeather` draw (`:858-866`), `assessWorkWindow` (`:867-870`), `hotDayStreak` (`:871-874`), then many more notification/deadline/alert slices. `buildSalesObservationSlices` (519) and `buildObservationTail` (391) continue the same pattern. All are read-only projections — pure except for the guarded weather local — but their **slice order and conditional key presence** are observable in prompts.

## Other dispatchers

- `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (765, 174-938): validate → catalog crop lookup → machine/operator binding → seed debit → order creation → `maybeActivateCropWorkOrder` → result.
- `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (752, 60-811): order lookup → resource binding → queue/activate branches → notices → result.
- `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (751, 185-935): species resolution → herd/lot lookup → sale gate (withdrawal/quarantine) → ledger settlement → reputation → result.
- `runner/scripted.ts#runScriptedFarmYears` (740, 165-904): validation (`:179-181`), run/session creation (`:182-214`), catalog lookups and preconditions (`:215-239`), counters (`:240-249`), per-year crop/layer script, sale settling, result assembly.
- `providers/session.ts#runProviderDay` (649, 313-961): budget discovery (`:318-334`), tally initialization (`:335-345`), abortable sleep (`:346-359`), usage/turn buffering (`:360-397`), then the morning→afternoon→evening→night loop.

## Purity summary

| Phase kind | Safe to extract as pure helper | Must stay stateful / ordered |
|---|---|---|
| Validation / lookup / computation | agronomy stress & kill gates; storage branch validation; tool argument guards if returned as data | — |
| Ledger / inventory / notices | — | all `postLedgerEntry`, `notices.push`, `inventory` debits, `structures.map` stamps |
| RNG | — | `livestock-tick.ts:643` `uniform`, `observe-views.ts:862` `dailyWeather` (seed-guarded) |
| Fixed system order | — | `tick.ts#runTick` loop, `agronomy.ts:1283-1296` grid tail, Night subsystem order |
