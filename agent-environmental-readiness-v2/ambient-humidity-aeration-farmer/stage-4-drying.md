# Stage 4 — Drying (ambient-humidity aeration farmer)

## Design intent

`lat.md/marketing-channels.md#Elevator and freight` and `lat.md/crops.md#Yield and harvest` treat drying as a real dryer operation: shrink, fuel use, cost and grade are settled. The persona burns dryer fuel only when aeration cannot reach safe moisture.

## Exposed / reachable / functional

- `manage_storage action=dry_batch|dry` (`src/farmbench/tools/registry/storage.ts#manage_storage:227`, branch at `:395-628`) is registered in the storage domain and reachable from M/A/E phases.
- It uses `resolveDryer` (`storage.ts:123-152`) and `planDryerBatch` (`drying.ts:448-486`) for a capacity-limited window (`PROVISIONAL_DRYER_AVAILABLE_HOURS = 10`, `storage.ts:51`), then `dryGrainLot` (`drying.ts:331-372`) to conserve dry matter and reprice. It posts a real `storage`/`cash` ledger entry (`:483-502` or `:559-578`), debits cash, and returns `CAPACITY_EXCEEDED` with a merged partial-dry lot when overflow remains (`:531-627`).
- `estimateDrying` is wired: called inside `dryGrainLot` (`drying.ts:345`) and echoed in the `estimate` spread of the tool result (`storage.ts:520`, `:616`); it is also exposed via `get_storage_status`-adjacent estimate branch (`storage.ts:900`).
- Schema exposure is complete: `input-schema-fallbacks.json tools.manage_storage` includes `targetMoisturePct`, `rateCentsPerBu`, `availableHours`, `capacityBuPerHour`, `fuelLitresPerBu`, `dryingTempC`, `exposureHours`, `lotId`; numeric typing is in `NUMERIC_TOOL_ARGS` (`input-schema-fallbacks.ts:573-577`).

## Broken / missing for an AI agent

- **Dead helper:** `dryerBatchFuelGallons` (`drying.ts#dryerBatchFuelGallons:398-417`) and its alias `batchDryingFuelGallons` (`:422`) have **no production caller** (grep across `src/` finds only definitions/exports/API barrel). The `fuelGallons` reported by `estimateDrying` uses a different constant (`PROVISIONAL_FUEL_GALLONS_PER_BU_PER_POINT = 0.02`, `drying.ts:46,100-104`), while `planDryerBatch` uses `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02` (`storage.ts:116,484`) and `automation-effects.ts` uses a third 1¢/bu-point basis. No fuel inventory, propane or utilities quantity is debited by `dry_batch`; only a flat `rateCentsPerBu` storage fee is charged. The persona's "burn fuel only when needed" edge has no physical consequence and three disagreeing estimates (Medium-High).
- `dryingHours`/`fuelGallons` in the result are advisory numbers, not balanced against any fuel asset or price feed; a caller-supplied `rateCentsPerBu` (default 8) sets the entire cost, so a call that removes zero moisture points still returns zero cost even when the fan/dryer ran (High-adjacent; see findings).

## How to fix

Consolidate on one catalog-backed fuel rate and call `dryerBatchFuelGallons` from `estimateDrying`/`planDryerBatch`; debit fuel inventory (or a metered `utilities` expense) alongside cash on each `dry_batch` using the actual moisture points removed, echo `fuelGallons` and `fuelCents` in result data, and delete the duplicate provisional constants. Add a seeded test that a hot/wet lot consumes strictly more fuel/cash than an aerated-then-dried lot.
