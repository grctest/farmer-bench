# Findings and fixes — flower cooler

Ranking: **Critical 3, High 5, Medium 3, Low 1** (12 findings). Every finding is **source-verified**; none is runtime-probed. "Fix" names the exact file/symbol to change; each finding carries a positive and a negative regression scenario. No source file was modified by this audit.

## Critical

### FCOOL-01 — No `flower_cooler` asset kind or structure row
`src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133` lists 12 kinds with no `flower_cooler`; `src/farmbench/engine/scenario.ts#STRUCTURES:83` has barn, machine shed, grain bin (bu), fuel tank, water system and fence, with no cold store. `addInfrastructureAsset:241` therefore cannot create one and `assertInfrastructureState:1292` has no kind to validate.
- **Fix:** add `'flower_cooler'` to `INFRASTRUCTURE_ASSET_KINDS:133` with its inspection due day/repair cost band, add a distinct `flower_cooler` row in `scenario.ts#STRUCTURES:83` (own id space, not a grain bin/silo/cellar alias), and register build/inspect actions in `tools/registry/infrastructure.ts#infrastructureToolEntries:100`.
- **Positive scenario:** one uniquely identified cooler is created with condition 100 and a resale basis.
- **Negative scenario:** a duplicate build or a grain-bin id reused as a cooler fails with `ALREADY_INSTALLED` and posts no cash.

### FCOOL-02 — No bunch capacity or temperature/RH setpoints in structure state
`src/farmbench/engine/state/storage-state.ts#StructureState:9` carries `capacity`, `capacityUnit`, `condition`, `resaleValueCents` and optional bin-prep/infrastructure-link fields only. There is no `capacityBunches`, holding temperature or relative humidity field.
- **Fix:** extend `StructureState:9` with optional `capacityBunches`, `holdingTemperatureC`, `holdingRhPct`, `nightsHeld` and `flowers` link fields, canonically omitted when absent so legacy hashes stay stable; update `assertStateInvariants:102` validators for the new bounds.
- **Positive scenario:** a built cooler reports bunch capacity and setpoints through status and observation.
- **Negative scenario:** a grain bin with no bunch fields prices grain as before and cannot accept a bunch lot.

### FCOOL-03 — No nightly bunch-decay caller
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935` applies grain storability and `FORAGE_STORAGE` bands only (`src/farmbench/engine/forage.ts#FORAGE_STORAGE:101`); no temperature/RH curve or bunch grade slide exists.
- **Fix:** add a flower holding band in `advanceStoredCropQuality:935` keyed on persisted temperature/RH and nights held, sliding grade a→b→c→cull and writing the decayed grade onto the persisted lot; call it from the Night path in `tick.ts#runTick:80`.
- **Positive scenario:** a cool, humid hold preserves grade for the published number of nights.
- **Negative scenario:** a warm hold slides to cull and prices below the cool lot at sale.

## High

### FCOOL-04 — Cooler is not an enabling tool
`src/farmbench/tools/registry.ts#availableToolsForState:714` and `src/farmbench/engine/observe.ts#buildObservation:2280` have no cooler predicate or view; downstream grading/sale tools can see warm, unstored bunches.
- **Fix:** add a cooler availability predicate in `availableToolsForState:714` and a load/setpoint/condition/next-tool block in `buildObservation:2280`; make florist sale/grade handlers refuse with `COOLER_REQUIRED`, `COOLER_FAILED` or `COOLER_WARM` and name `cool_bunches`/`repair_infrastructure` as enabling tools.
- **Positive scenario:** only bunches held in a working, in-range cooler can be graded and sold.
- **Negative scenario:** a warm or failed cooler rejects a sale non-destructively and the bunches remain available after repair.

### FCOOL-05 — No florist grades or decay-to-price table rows
`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19` (re-exported at `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:46`) has no `florist_a/b/c/cull` rows, so `settledLotPriceCents:123` cannot price a decayed bunch.
- **Fix:** add strictly ordered florist rows to `grade-discounts.ts#GRADE_DISCOUNTS:19` and a cull rule that refuses premium sale; route every florist outlet through `settledLotPriceCents:123`.
- **Positive scenario:** grade a earns strictly more than b and c, and a cull cannot be sold as grade a.
- **Negative scenario:** a caller-supplied grade or price is ignored and settlement uses the persisted grade.

### FCOOL-06 — No construction cash/lead posting
No build action debits a construction cost or applies a lead through `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; a failed build has no rollback path for the cooler.
- **Fix:** add a priced build handler in `tools/registry/infrastructure.ts#infrastructureToolEntries:100` that posts once through `postLedgerEntry:141`, applies the published lead, sets condition 100, and refuses duplicate or blocked placement before any cash moves.
- **Positive scenario:** a successful build posts one balanced entry and creates one structure.
- **Negative scenario:** insufficient cash or a blocked/duplicate build posts nothing and creates no asset.

### FCOOL-07 — Failed-storage spoilage is grain-only
`src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor:699` derates only failed `grain_bin`/`silo` assets; `failedInfrastructureKinds:721` and `infrastructureBlocksField:734` have no flower kind.
- **Fix:** extend `failedStorageSpoilageFactor:699` to include `flower_cooler` linked by `infrastructureAssetId`, and add the kind to the field-work block codes so a failed cooler both spoils bunches faster and blocks dependent work.
- **Positive scenario:** a failed cooler raises nightly decay and emits a repair-enabling notice.
- **Negative scenario:** a repaired, fully conditioned cooler returns spoilage to the base factor and unblocks work.

### FCOOL-08 — No bunch entry gate; grain entry procedure is misapplied risk
`src/farmbench/engine/drying.ts#binEntryAllowed:991` is a confined-space human safety procedure; `storageCapacityAvailable:371` bounds generic lot quantities. Neither enforces bunch capacity or rejects over-capacity deposits.
- **Fix:** add a `cool_bunches` entry gate that calls `storageCapacityAvailable:371` with an engine-derived bunch quantity, accepts only the remaining capacity, and returns `COOLER_FULL` without discarding bunches; do not reuse `binEntryAllowed:991` for lot intake.
- **Positive scenario:** a partially full cooler accepts exactly the remaining bunch count.
- **Negative scenario:** a full cooler rejects the deposit with `COOLER_FULL` and the next enabling tool, leaving the lot intact.

## Medium

### FCOOL-09 — No recurring energy/handling-labour cost
No nightly or per-cool action posts energy or handling labour through `postLedgerEntry:141`; `scoreFarmRun:968` has no cooler cost line.
- **Fix:** charge published `energyCentsPerNight` and handling minutes via `settleWorkerPay:169`/`ownerLaborCostCents:414` from persisted load, stamped once per cooler per night.
- **Positive scenario:** a loaded cooler posts one energy and labour entry per night.
- **Negative scenario:** a caller cannot supply a zero-cost/free-cooling label; a repeat call within the same night posts nothing.

### FCOOL-10 — No cooler-specific NAV/disposal accounting
`computeNav:757` and `computeDetailedNav:1484` price structures and registered infrastructure generically; `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:34` has no cooler instance to value or write down.
- **Fix:** register the cooler as exactly one valued structure/infrastructure asset, price it from persisted condition at disposal through `resaleValueAtCondition:400`, and assert no double count of asset and proceeds under `assertStateInvariants:102`.
- **Positive scenario:** NAV includes the cooler once and sale proceeds replace, not add to, its value.
- **Negative scenario:** a stale structure after disposal is rejected and cannot keep contributing NAV.

### FCOOL-11 — Generic inspection/night/repair has no cooler instance
`inspectInfrastructureAsset:409`, `advanceInfrastructureNight:1393`, `repairInfrastructureAsset:497` and `clearLinkedStorageFailure:469` are live but never touch a flower cooler.
- **Fix:** after FCOOL-01, register the kind with the inspection cadence from `infrastructure-service.ts#infrastructureDueDay:36`; wire `applyStructureWeatherDamage:750` and `protectAssetsFromFlood:1069` to it and require full condition in `repairInfrastructureAsset:497` before clearing the linked failure.
- **Positive scenario:** a storm-damaged cooler is inspected, repaired and cleared on live Night ticks.
- **Negative scenario:** a rejected repair consumes nothing and the cooler remains failed with spoilage active.

## Low

### FCOOL-12 — Stale settlement citation in the prompt
The prompt cites `engine/market-sale-paths.ts#buildSettlementTicket`; the live ticket builder is `src/farmbench/engine/elevator.ts#buildSettlementTicket:842`, a grain-specific path. No florist ticket builder exists.
- **Fix:** when implementing the cooler, add a florist settlement ticket in the market-sale-paths authority and update the design-doc citation (by the documentation owner, not this audit).
- **Positive scenario:** a florist sale produces a state-derived ticket with grade and decay inputs.
- **Negative scenario:** a grain ticket cannot be reused to price bunches and no caller-supplied price overrides the grade table.
