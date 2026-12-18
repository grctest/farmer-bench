# Stage 4 — Re-buy pivot: which allocators are safe

After the sell pivot the arrays grow again. This stage traces each id family's allocator and decides whether a removed id can be re-minted while another record still references it.

## Family-by-family trace

| Family | Allocator | Basis | Pivot verdict |
|---|---|---|---|
| work order | `src/farmbench/engine/scheduler/work-orders.ts#allocateWorkOrderId` (lines 46–67) + `workOrderIdSequence` | max live id and persisted sequence | **Safe for the numeric family.** `invariants.ts` lines 1406–1412 reject a sequence behind live ids; the main creators thread the returned sequence (`tools/registry-work-orders.ts` 1258, `tools/registry/scheduler.ts` 839/977, `engine/agronomy-field-weather.ts` 229, `tools/registry/machinery/hire-contractor.ts` 1227). Contractor/automation orders use distinct non-numeric forms (`WO-CONTRACTOR-…`, `WO-AUTO-…`), which the numeric allocator cannot collide with. |
| credit disbursement | `src/farmbench/tools/registry/finance-credit.ts#request_credit` (lines 435–448) | persisted `credit_request_seq` | **Safe.** The comment states the exact reason: "array length would reuse ids after a disbursement is removed." |
| apiary colony | `src/farmbench/engine/apiary-gates.ts#allocateColonyId` (lines 55–66) + `withColonyHighWater` (69–80) | live `B-<n>` ids + `apiaryColonyHighWater` | **Safe after the first allocation.** Writers at `tools/livestock/registry-livestock-bees-actions.ts` lines 303/348 (establish) and 1105/1210 (split) persist the mark; `invariants-livestock.ts` lines 626–637 fail a mark behind a live id. |
| herd | `src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId` (lines 126–139) | live herd ids + genetics `herdId` + `herdIdHighWater` | **Mostly safe, one opening window.** The mark is written only when a *new* herd is allocated (lines 2198–2200, 2362–2369). The opening `H-001` has no mark; if its only surviving reference (a genetics row) is pruned at the 400-row cap before the first new-herd buy, `H-001` is re-minted. |
| machine | `src/farmbench/core/ids.ts#nextMachineId` (lines 251–268) | live machines + term loans + work orders' `machineId`/`lastMachineId`/`powerUnitId` + scheduled `id`/`productId` + program applications + auction `machineId` | **Unsafe by design with gaps.** `machinery.ts` lines 244–247 documents that machine ids are reused after a sale; the scan misses `configuredAttachmentId`, `effectData.requiredAttachmentId`, and `programsState.funds` keys such as `tax_basis:<machineId>`. |
| field | `src/farmbench/core/ids.ts#nextFieldId` (lines 221–244) | live fields + parcels + leases + work-order `fieldId`/`enterpriseId`/contractor field + scheduled contractor field | **Unsafe.** `sell_land` removes fields (`leases.ts` lines 1262–1267) while harvest summaries (`engine/harvest-summary.ts`, `HARVEST_SUMMARY_RETENTION_YEARS` = 4 at line 12), irrigation events (`state/water-state.ts` lines 52–61, capped at 24), sensors, ecosystem records, manure records and NMP field plans keep naming the field. |
| inventory lot | many local sites | often `state.inventory.length + 1` or `ledger.postings.length + 1` | **Mixed.** Ledger-length bases are monotone; inventory-length bases are not. `tools/registry/field-work.ts` line 1653 mints `L-PASTURE-<year>-<day>-<inventory.length+1>` and `tools/registry/community.ts` line 944 mints `NB-<neighbour>-…-<inventory.length+1>`; both can collide after a sale. |
| scheduled item | many local sites | `state.scheduled.length + 1` | **Unsafe.** `markets.ts` line 410 (`SCHED-<n>`), line 1892 (`PROC-…`), `registry-livestock-sales.ts` line 2337 (`PART-…`), `registry-livestock-depth.ts` line 831, `programs.ts` lines 695/1052 (`GRANT-…`), `logistics.ts` line 580. Scheduled rows are removed on settlement (stage 3). |
| genetics record | `src/farmbench/engine/livestock-cohorts.ts#nextGeneticsRecordSequence` (lines 1017–1031) | highest retained matching prefix | **Recyclable after pruning.** The ledger is capped at 400 and pruned first-in (lines 994–1013), so an evicted prefix restarts at 1. |
| ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` (lines 216–262) | `nextPostingSequence` | **Safe.** The invariant at `invariants.ts` lines 1253–1261 requires the sequence to advance beyond the journal. |
| mixing-pad spill | `src/farmbench/engine/nutrient-timing.ts#recordMixingPadSpill` (lines 599–631) | retained suffix + `mixingPadSpillHighWater` | **Safe.** The comment at lines 599–601 names the `length + 1` bug and avoids it; `invariants-extra.ts` lines 3053–3122 checks the mark. |
| housing | `src/farmbench/tools/registry/housing.ts#invokeCreateHousing` (lines 264–272) | `HSG-<n>` over housings + `housing_seq` | **Safe while housing rows are retained.** The duplicate check at lines 335–342 refuses an existing id. |
| worker | `src/farmbench/tools/registry/labor.ts` line 624 | `nextSequenceNumber('worker', existing)` | **Safe by retention.** Fired workers stay in the array (`employed: false`, lines 1075–1090). |

## The concrete re-buy chains

### 1. Scheduled id re-minted after settlement (F1)

`place_limit_order` mints `SCHED-${state.scheduled.length + 1}` (`markets.ts` line 410). `settleLimitOrdersNight` removes settled rows (`market-system.ts` lines 1698, 1771, 1827). Construct the state statically:

1. day A: scheduled = `[SCHED-3]` (length 1) → place → `SCHED-2`;
2. scheduled = `[SCHED-3, SCHED-2]` (length 2) → place → `SCHED-3`, a duplicate of a live row.

`assertUniqueIds` (`invariants.ts` lines 1398–1401) then rejects the call with `VALIDATION_ERROR`/`INVARIANT_VIOLATION` from the dispatcher (`dispatcher.ts` lines 1618–1639). When the old row has already settled, there is no duplicate to catch, but `NOTICE-LIMIT-FILLED-SCHED-3` and the ledger memo `Limit order fill: SCHED-3` still name the old order.

The same construction applies to `PROC-` pickups (`markets.ts` line 1892, removed at processing settlement), `PART-` forecasts (`registry-livestock-sales.ts` line 2337, cleared by `livestock.ts` lines 748–758) and `GRANT-` payments (`programs.ts` lines 695/1052).

### 2. Field id re-minted after land sale (F2)

`sell_land` removes `F-00N` from `state.fields` (`leases.ts` line 1267). `nextFieldId` (`ids.ts` lines 221–244) does not read `extendedSystems.harvestSummaries` (records carry `fieldId`, `state/types.ts` line 424), `water.irrigationEvents[].fieldId` (`water-state.ts` line 54), sensors (`sensing-state.ts` lines 30/48), ecosystem records (`advanced-systems-state.ts` line 386), manure records (`manure-state.ts` lines 11/33/57) or NMP field plans. If the sold field was the highest, the next `buy_land`/`lease_land`/auction mints the same `F-00N` (`leases.ts` lines 480, 627, 920, 1480; `land-auctions.ts` line 486). `upsertHarvestSummary` then keys new rows by `fieldId:cropId:yearIndex` (`harvest-summary.ts` lines 83–131), so the new field aggregates into the old field's recap rather than starting fresh.

### 3. Machine id re-minted while an old order still names it (F3)

`nextMachineId` scans `order.machineId`, `order.lastMachineId` and `order.powerUnitId` (`ids.ts` lines 254–258) but not `order.configuredAttachmentId`. That field is written by `tools/registry-work-orders.ts` (lines 810–812, 1289) and read at completion as either an equipment id or a machine id (`engine/crop-operations.ts` lines 409–414; `crop-completion.ts` lines 916–921). `sell_machine` only refuses machines in `boundMachineIds(state.workOrders)` (`machinery.ts` line 1504), and `boundMachineIds` filters on `order.machineId` only (`scheduler/work-orders.ts` lines 1797–1802). So a machine used solely as a configured attachment can be sold; the old order keeps its id; a later `buy_machine`/`lease_machine` can mint the same `M-` id because nothing in `nextMachineId` sees the attachment reference. The hub does not check that reference either: `assertWorkOrders` checks only `machineId` and `operatorId` (lines 928–953), and `invariants-foundation.ts` line 800 merely bounds `configuredAttachmentId` as a string.

## Re-buy verdict

The best-defended families are the ones with a persisted high-water mark, and the codebase already contains the pattern and even the explanatory comment (credit, mixing pads). The pivot-weak families are those still minting from array length or scanning an incomplete reference list.
