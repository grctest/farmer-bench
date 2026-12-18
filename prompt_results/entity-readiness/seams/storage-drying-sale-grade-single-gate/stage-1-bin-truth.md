# Stage 1: Bin truth

Verdict: **Fully functional** · Evidence class: **source-verified** (static; no runtime probe)

## Persona / evidence frame

Seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All statements below are derived from current source; none is a runtime observation.

## Complete trace

| Aspect | Current-source evidence | Exact source symbol |
|---|---|---|
| Public tool | `manage_storage` with `action: 'enter_bin'`; `store_grain`; bin-prep/aerate companions. Provider-visible schemas. | `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`name: 'manage_storage'` at `:2348`, `name: 'store_grain'` at `:2410`) |
| Handler | `enter_bin` branch reads the lot's persisted moisture and its co-residents' persisted moisture/handling class before admitting it. | `src/farmbench/tools/registry/storage.ts:2382` (`enter_bin`), `:2665-2686` |
| Mutation | Wet-into-dry averaging decision; no caller moisture argument. On a partial dry, the overflow's moisture is blended into the merged lot once. | `src/farmbench/engine/storage-logistics.ts#binMixingDecision` (`:1168`), `#binMixingSpoilageShare` (`:1217`); `src/farmbench/tools/registry/storage.ts:1571-1585` |
| Night caller | The bin moisture spread and handling classes are re-read every Night; co-located lots refresh each other's risk indexes so a heating mate uplifts its neighbours. | `src/farmbench/engine/market-system.ts:598-641` (`binMixingSpreadPct`), `:755` (`applyCoStoredRiskIndexesNight`) |
| Observation | `get_bin_safety_status` / storage status publish structure, resident moistures, spread, handling classes and risk. | `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/engine/drying.ts#lotBinTemperatureC` |
| Ledger effect | Bin entry and drying post their own once-keyed ledger lines; mixing itself is a decision/pricing input, not a second cash charge. | `src/farmbench/engine/drying.ts#dryerBatchOnceKey` (`:93`) |
| Exact source symbol | `binMixingDecision` derives spread from `newMoisturePct` + `residentMoisturesPct`, not a caller label. | `src/farmbench/engine/storage-logistics.ts:1168-1211`; caller at `src/farmbench/tools/registry/storage.ts:2680-2686` |

## Gate matrix

| Gate | Status | Evidence | Symbol |
|---|---|---|---|
| Exposed | Pass | `manage_storage` / `store_grain` are registered with action schemas | `storage.ts#storageToolEntries` |
| Reachable | Pass | Requires a real inventory lot, bin capacity and a catalog handling profile; those are opening-state facts | `storage.ts:2665-2679`; `lat.md/crop-operations.md#Hauling and storage` |
| Executed | Pass | `enter_bin` handler calls the decision before the write | `storage.ts:2382`, `:2680` |
| Effective | Pass | Incoming moisture is `lot.moisturePct`; residents are `state.inventory` co-tenants; spread is computed, never caller-supplied | `storage.ts:2670-2686`; `storage-logistics.ts:1192-1197` |
| Observable and recoverable | Pass | Refusal returns `BIN_MOISTURE_SPREAD` / `BIN_HANDLING_CLASS_MISMATCH` with spread detail; segregation (isolate to own bin) is the recovery | `storage.ts:2687-2701`; `drying.ts#coStorageIsolationOnceKey` (`:1495`) |
| Settled and durable | Pass | Spread survives into Night decay and the elevator mixing dock; persisted on the lot's bin assignment | `market-system.ts:633-641`; `elevator.ts#buildSettlementTicket` `mixingDockageCents` |
| Repeatable and economical | Pass | Partial-dry overflow moisture is blended once at merge; the once-key blocks a second charge for the same batch | `storage.ts:1571-1585`; `drying.ts#dryerBatchOnceKey` |

## Trace notes

- **Source-verified:** the handler passes `lot.moisturePct ?? null` and the co-resident moistures read from `state.inventory` into `binMixingDecision`; there is no `moisturePct` input field on `enter_bin` that could override the lot's persisted value (`src/farmbench/tools/registry/storage.ts:2680-2686`).
- **Source-verified:** handling class is compared from the same persisted records, so an oilseed lot cannot quietly share a bin with grain and dodge the gate (`storage.ts:2676-2679`, `storage-logistics.ts:1175-1188`).
- **Source-verified:** the Night pass re-derives spread from persisted bin membership, so isolating a wet lot removes the uplift on its former mates (`market-system.ts:755`, `drying.ts#effectiveGradeForLot` co-storage branch `:1464-1472`).

## Findings

None. (Resolved-since-prior-audit note: prior audit also passed this stage; current source still derives spread from lots.)

## Resolved since prior audit

- `binMixingDecision` still derives spread from persisted lots, not a caller moisture label — re-verified at `storage-logistics.ts:1168-1211` and its live caller at `storage.ts:2680-2686`. Not re-reported as open.
