# Stage 9 — Interaction with storage / handling and the enterprise it serves

**Stage verdict:** Partially functional. Storage capacity, safe-moisture and wet-holding clocks, and the custom-hire combine fallback are wired; the combine's own grain-tank/unload leg is not. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `unload_grain` moves bushels to truck or bin | catalog op `unload_grain`; `engine/scheduler/work-orders.ts:25` | `source-verified` | Exposed / Executed | **Fail** — no tool, no handler, no truck/bin transfer from a combine tank. `CC7-002` (High). Grain reaches inventory directly at harvest completion (`crop-completion.ts:1152`) or via `store_grain` (`tools/registry/storage.ts#store_grain:1047`) |
| `storageCapacityAvailable` gates a full bin | `engine/storage-logistics.ts#storageCapacityAvailable:229`; callers `tools/registry/storage.ts:711,717,1128,1156` | `source-verified` | Reachable / Effective | Pass — `store_grain` refuses over-capacity with an actionable read |
| `loadGrainHandlingCatalog` resolves receiving/handling profile | `catalog/grain-handling.ts#loadGrainHandlingCatalog:85-91`, `#parseGrainHandlingCatalog:94-119`; wired into `catalog/loader.ts:226`; grain handling passed into harvest completion at `engine/scheduler/index.ts` and `tools/registry/machinery.ts:1276` | `source-verified` | Reachable | Pass — crop profiles (moisture ranges, drying fees, holding hours) are validated once and consumed at settlement |
| `safeStorageMoisture` and wet-holding clocks start at harvest | `engine/drying.ts#safeStorageMoisture:68`; `engine/observe.ts`/storage readouts; `tools/registry/storage.ts:945,999-1001,1250-1321` (`wetHoldingClockAtHarvest` `:1288`); `engine/crop-completion.ts#applyHarvestCompletion(... grainHandling ...)` | `source-verified` | Effective / Observable | Pass — moisture gate and holding window are stamped on the lot at harvest/settlement |
| `hire_contractor` is a genuine custom-combine fallback when this unit is out of service | `tools/registry/machinery.ts#hire_contractor:885-1427`: `combine_harvest` → operation `harvest` (`:1225`), capacity check `bookContractor` `:1194-1211`, synthetic completed order `:1246-1278` calling `applyCropWorkOrderCompletion`, cash + reputation posted `:1317-1406`; `engine/contractor-capacity.ts#bookContractor` | `source-verified` | Reachable / Effective | Pass — custom harvest mints a real graded lot and does not require the owned combine |
| Grain must not appear from a combine job that never ran | lot id `L-${order.id}` (`crop-completion.ts:1153`) is created only on completion; `assertStateInvariants` checks lot money/quantity (`invariants.ts:892-895`) | `source-verified` | Effective | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `store_grain` / `manage_storage` (`action` variants, machinery/storage domain, generated closed schemas with `lotId`/`lot_id`, `structureId`, `fieldId`/`field_id`); `hire_contractor` (`action: hire_contractor`, generated schema with `service`, `fieldId`/`field_id`, `acres`, `startDay`/`start_day`, `bookOnly`/`book_only`, `rateCentsPerAcre`, `boundaryId`, `grade`).
- **Registration / availability predicate:** storage entries in `tools/registry/storage.ts#storageToolEntries`; `hire_contractor` in `machineryToolEntries:885-1427`; `availableToolsForState` gates `hire_contractor` on `externalLaborAllowed(state)` (`tools/registry.ts:510-512`) — a state-derived predicate, not caller-forged; uniqueness at `:432-441`.
- **Handler:** `store_grain` capacity/moisture checks (`tools/registry/storage.ts:1128,1156,945`); `hire_contractor.invoke`.
- **Engine mutation:** inventory lots move to structures; `wetHoldingHours`/`wetHoldingLimitHours` stamped (`:1258-1310`); contractor path calls `applyCropWorkOrderCompletion` and posts ledger/reputation.
- **Scheduler / Night caller:** harvest completion is invoked by `engine/scheduler/index.ts:1623-1626`; grain-handling catalog threaded from `context.catalog.grainHandling` (`tools/registry/machinery.ts:1276`); contractor bookings settle via their scheduled entries.
- **Persisted state + invariants:** `state.inventory`, `state.structures` capacity, lot moisture/holding fields, `state.scheduled` contractor bookings; invariants `invariants.ts:892-905`.
- **Observation / alert:** storage `enablingTool: manage_storage` and low-reserve hints (`observe.ts:172-177`); `hire_contractor` opportunity in `engine/profit-opportunities.ts:299`.
- **Ledger / NAV settlement:** grain lots feed `sell_spot`/elevator; contractor hire posts `contractor_expense`/`cash` once; no combine-tank leg to settle (`CC7-002`).
- **Callers / rollback / duplicates / units:** `storageCapacityAvailable` has four live callers; `safeStorageMoisture` has one; capacity/moisture rejections are non-destructive; bushel quantities integer through `harvestToInventory`.

## Finding references

- `CC7-002` — no `unload_grain` tool, no 350 bu tank state, no full-tank gate (High).
- `CC7-004` — duplicate fuel cash charge on the combine's own work orders (Medium; stage 5).
