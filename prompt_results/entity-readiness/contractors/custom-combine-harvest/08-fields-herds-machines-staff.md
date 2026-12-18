# Stage 8 - Interaction with fields, herds, machines and staff

**Gate (Effective):** the booking consumes a real `fieldId` in phase M/A/E; harvest settlement changes the crop stand and inventory on that field only; compatible header and machine state are honoured if supplied; crew-days substitute for unavailable operator capacity without double-counting owned labour; nearby herds, hives and fields are not spuriously damaged; the service stays distinct from owned-machine and operator work orders.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Real field id and phase | `state.fields.find(...)` (`hire-contractor.ts:285-288`); phase M/A/E (`:204`) | source-verified |
| Settlement scoped to the field | `applyHarvestCompletion` indexes the order's field and writes `fields[fieldIndex]` (`crop-completion-harvest.ts:589-607`, `:1635-1646`) | source-verified |
| Header honoured | Immediate validates the named header or picks a scoped one (`hire-contractor.ts:874-922`) | source-verified |
| Machine state | No owned machine is bound: `machineId: 'CONTRACTOR'` (`hire-contractor.ts:968`, `:1237`); no owned machine wear or fuel (comment `:1224-1226`; `fuelCents: 0`, `wearHours: 0` in the result `:1308-1310`) | source-verified |
| Operator capacity | No operator id is bound; no owner/worker hours are recorded; the scheduler is not involved | source-verified |
| No double count of owned labour | The hire path never calls `recordOperatorHoursWorked` or the scheduler reserve | source-verified |
| Herds/hives untouched | The harvest completion returns state with fields, inventory, ledger, finance, machinery, summaries, notices and harvestLog only (`crop-completion-harvest.ts:1751-1790`); no livestock/apiary write | source-verified |
| Distinct from owned work orders | Synthetic `WO-CONTRACTOR-*` ids; the persisted order has `machineId: null`, `operatorId: null` (`hire-contractor.ts:1232-1260`) | source-verified |
| **Zoned field stands are not reachable** | see stage 2: `field.cropStand` only (`hire-contractor.ts:846-860`; `coop-system.ts:1002`, `:1316`) while zone stands live on `field.zones[].cropStand` (`crop-zone-commit.ts:980-990`) | source-verified |
| **No pool drawdown for immediate work** | see stage 4: only scheduled bookings count (`hire-contractor.ts:113-140`) | source-verified |
| Rock damage on a contractor machine | `postHarvestLedger` debits repairs/cash with `order.machineId = 'CONTRACTOR'` and no trap (`crop-completion-harvest.ts:553-573`) | source-verified |

## Trace

- **Tool/schema:** `hire_contractor`.
- **Registration/availability predicate:** machinery M/A/E; external labour allowed.
- **Handler:** `hireContractorToolEntry.invoke`.
- **Engine mutation:** field stand/inventory/soil; no machinery or labour mutation.
- **Scheduler/Night caller:** booked harvest in the labor Night pass; no scheduler binding.
- **Persisted state/invariants:** field records, inventory, scheduled booking, reputation.
- **Observation:** field and contractor slices.
- **Ledger/NAV settlement:** `contractor_expense`/cash, plus any harvest-path repair postings.
- **Exact source symbols:** `applyHarvestCompletion`, `applyHarvestFieldChanges`, `applyHarvestDowntime`, `recordOperatorHoursWorked` (not called).
- **Evidence class:** source-verified.

## Assessment

Partial. The service is genuinely separate from owned-machine and operator work: it binds no owned machine, charges no wear or fuel on owned kit, records no operator hours, and touches only the named field's crop and inventory; no herd or hive is written. The two structural gaps are zoned-field reachability (CCH-C1) and the missing pool drawdown for immediate work (CCH-H1). A smaller inconsistency is that a stony field books rock-damage repairs against the farm for a contractor-owned machine (CCH-M13).
