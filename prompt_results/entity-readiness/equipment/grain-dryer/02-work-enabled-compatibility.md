# Stage 2: Capability and compatibility

**Stage verdict: Partially functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Exactly one `manage_storage` entry (order 25) and one `store_grain` entry (order 26); provider-visible schemas admit `lotId`, `structureId`, `availableHours`, `targetMoisturePct`. |
| Reachable | PASS | `dry_batch` needs only an existing bushel lot and a grain-handling profile; the provisional dryer profile satisfies capacity without a persisted asset. |
| Executed | PASS | Handler → `dryGrainLot`/`planDryerBatch` → inventory mutation + batch record + ledger. |
| Effective | PASS | Lot moisture/quantity/grade persist; destination capacity and safe-moisture gates refuse unsafe handoff. |
| Observable and recoverable | PARTIAL | Specific codes exist (`NON_GRAIN_LOT`, `ALREADY_DRY`, `UNSAFE_STORAGE`); controller and dryer-specific notices are absent (GD-OBSERVE). |
| Settled and durable | PARTIAL | Fuel/fee post once behind batch ids; asset/controller durability blocked by GD-06. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; controller path dead (GD-CTRL). |

## Complete trace

- **Public tool/action + schema.** `manage_storage` action dispatcher `src/farmbench/tools/registry/storage.ts#2355-2404` routes `dry_batch`/`dry` to `dryBatch`; `store_grain` (#2408+) assigns a lot to a bushel structure. Keys come from `input-schema-fallbacks.json#manage_storage` (lotId, structureId, targetMoisturePct, availableHours, etc.).
- **Registration / availability predicate.** `src/farmbench/tools/registry/storage.ts#storageToolEntries` is a single ordered export; no shadow/duplicate dryer entry found. `dry_batch` requires an existing inventory lot (#1157-1165), a catalog grain profile (#1192-1207) and a serviced dryer **if one is persisted** (`dryerIsServiced`, #586-592).
- **Handler / compatibility gates.** `dryBatch` refuses a haul-reserved lot (`PRECONDITION_FAILED`, #1166-1179), a non-bushel lot (`NON_GRAIN_LOT`, #1180-1191), a lot with no handling profile (`GRAIN_HANDLING_PROFILE_UNAVAILABLE`, #1197-1207), an already-dry lot (`ALREADY_DRY`, #1242-1253) and a broken dryer (`DRYER_BROKEN`, #1209-1220). `drying.ts#bushelOnlyLotBlock` (used by `dryGrainLot` at #801-804) rejects ornamental bunch lots with the shared non-bushel code.
- **Destination handoff.** When `structureId` is supplied, `dryBatch` checks the destination exists, is bu-capacity, has `storageCapacityAvailable(used - own, capacity)` ≥ accepted bushels, and `safeStorageMoisture(target, profile.max)`; otherwise `UNSAFE_STORAGE` with `redirect: ['store_grain']` (#1274-1307). `storage-logistics.ts#762-767/#770-778` own the capacity math. `store_grain` separately refuses a failed grain-bin/silo asset (`STRUCTURE_FAILED`, storage.ts#2435-2445).
- **`binEntryAllowed` clarification.** The prompt asks this gate to guard the destination; source shows it is a **confined-space human-entry procedure** (`drying.ts#1863-1877`: oxygen ≥19.5 %, no crust, harness, standby observer) and deliberately **not** lot intake (`lat.md/machinery-labor.md#31`). Lot capacity/safety comes from `storageCapacityAvailable`/`safeStorageMoisture` as above. This resolves the prompt's conflation; no change needed.
- **Controller compatibility.** `autoGrainDrying` (`automation-effects.ts#838-856`) only plans lots with `unit === 'bu'`, positive quantity and numeric moisture, using the same `planDryerBatch` as the manual path; it cannot be bound to roots/livestock products. But it idles without a persisted dryer (GD-CTRL).
- **Scheduler/Night caller.** `runNightAutomations` (`automation.ts#564-845`) executes only a serviced, powered, rule-bound asset; `applyAutomationEffect` case `grain_dryer_controller` (`automation-effects.ts#1022`) calls `autoGrainDrying`.
- **Persisted state / invariants.** Dried lot + `dryingBatches` queue written by `dryBatch` (#1437-1450); `assertDryingBatchState` (drying.ts#347-369) rejects duplicate ids, missing-lot live batches and impossible status; run by `assertStateInvariants` (#235).
- **Ledger/NAV.** `dryerBatchFeeOnceKey`/`dryerBatchOnceKey` post fee and fuel once (#1400-1436); `postLedgerEntry` recomputes cash. No asset NAV (GD-06).
- **Evidence class:** source-verified.

## Entity-specific checks

- Refuses already-dry lot with a specific code? **Yes** (`ALREADY_DRY`).
- Refuses a different crop type? **Yes** via `GRAIN_HANDLING_PROFILE_UNAVAILABLE`/`NON_GRAIN_STORAGE_PROFILE` (storage.ts#1197-1207, #2185-2207).
- Destination gated by capacity/safe moisture? **Yes** (`UNSAFE_STORAGE`).
- `storageToolEntries` exposes compatible handoff? **Yes** (`manage_storage` + `store_grain`).
- Controller only automates supported batches? **Yes** when a dryer exists; unreachable otherwise.

## Findings

- **GD-CTRL — High** — controller capability dead in a fresh run.
- **GD-OBSERVE — Medium** — no dryer/batch status or specific enabling alerts.

Back to the [pack index](../README.md).
