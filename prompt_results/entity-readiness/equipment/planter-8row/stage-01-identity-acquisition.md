# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional.** The `planter_8row` catalog row resolves once with the advertised values, and buy/lease paths debit cash once through the ledger and make the implement available immediately (0-day lead) with source-verified used-condition/hours. All claims below are `source-verified`; runtime is **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| `plant` is a valid equipment operation | `src/farmbench/catalog/equipment.ts:8-29` `EQUIPMENT_OPERATIONS` | source-verified | Exposed |
| Exactly one `planter_8row`: T1 planter, tractor mount, `required_power_hp:75`, width 6.1 m, 5 ac/h, prices 1,800,000/945,000/40,500, `lead_time_days:0`, `fuel_capacity_l:null`, `capabilities:["plant"]` | `src/farmbench/catalog/data/equipment.json:86-110`; parsed/validated by `src/farmbench/catalog/equipment.ts:164-197` `parseEquipmentCatalog` (duplicate-ID guard at 171-175) | source-verified | Exposed / Reachable |
| Tractor-mount implements must publish `required_power_hp`; an orphan implement (no tractor ≥ required hp) fails catalog load | `src/farmbench/catalog/equipment.ts:211-215`, `224-242` `assertNoOrphanImplements` | source-verified | Reachable |
| Starting fleet unit: condition 65, `engine_hours:null`, resale 1,000,000¢ | `src/farmbench/catalog/data/equipment.json:895-899`; schema `src/farmbench/catalog/equipment.ts:128-136` | source-verified | Persisted state |
| Used purchase arrives condition 58 / 2,000 h with 0-day lead; new arrives condition 100 / 0 h | `src/farmbench/tools/registry/machinery.ts:333-355` (`USED_MACHINE_CONDITION`, `used ? 2000 : 0`, `equipmentLeadTimeDays`), `430-462` | source-verified | Executed / Effective |
| Options add price and stamp weight; cash posted once via ledger; `buyMachine` owns only the asset side | `src/farmbench/tools/registry/machinery.ts:344-354`, `446-452`, `463-483`; `src/farmbench/engine/equipment-acquisition.ts:17-44` `buyMachine` (`cashAlreadyPosted`) | source-verified | Settled |
| Lease = 40,500¢/mo × 12; month 1 now, 11 scheduled; options spread over 12 | `src/farmbench/tools/registry/machinery.ts:683-839` (`leaseMachineCostCents` at `equipment-acquisition.ts:71-76`) | source-verified | Settled |
| Resale is recomputed from a stable full-condition basis (1,000,000 / 0.65 ≈ 1,538,461¢) | `src/farmbench/engine/machinery.ts:256-263` `fullConditionValueCents`, `266-278` `resaleValueAtCondition`, `286-298` `withRecomputedResale` | source-verified | Settled |

## End-to-end trace

1. **Public tool / action + exact schema.** `buy_machine` (`tools/registry/machinery.ts:309-505`), domain `machinery`, action `buy`, phase `M/A/E`; hand-written closed input schema projected by `tools/registry.ts:398-405` and exported via `exportToolSchemas:586-645`. Required-alternatives table in `tools/registry.ts:258-313` does not list `buy_machine`, so validation uses its declared schema; `validateToolArgs` at `runner/tool-validation.ts:39-71`. `lease_machine` at `tools/registry/machinery.ts:683-839`.
2. **Registration / availability predicate.** `machineryToolEntries` (`tools/registry/machinery.ts:180`, entries spread from auction/repair at 634-635, configure at 679, calibrate/refuel/lay-up at 841/1506-1507) → `orderedTools` (`tools/registry.ts:113-193`) → `TOOL_REGISTRY` (380-429; duplicate names throw at 432-441). `providerVisibleTools` (520-522) hides placeholders only; `availableToolsForState` (498-517) filters by phase, `available`, prerequisite/domain. `findTool` at 471-473.
3. **Handler.** `buy_machine.invoke` resolves the catalog row (318-330), rejects unknown option ids, computes price, rejects duplicate machine id (359-363), posts ledger `equipment`/`cash` (463-480), calls `buyMachine` with `cashAlreadyPosted:true` (481-483). `lease_machine.invoke` posts `rent`/`cash` for month 1 (741-758) and schedules months 2-12 (759-779).
4. **Engine mutation.** `buyMachine` appends `MachineState` and records purchase basis; `leaseMachineCostCents` is a pure 12× quote; `withRecomputedResale` keeps condition/resale/full-basis consistent at every condition write.
5. **Scheduler / Night caller.** Acquisition is synchronous (no work order). The Night machinery system emits `MACHINE_DELIVERED` on arrival (`engine/machinery-system.ts:843-860`); for a 0-day lead there is no arrival wait, and `machineDelivered` (`engine/machinery.ts:390-398`) is true immediately.
6. **Persisted state + invariants.** `MachineState` lives in `state.machinery.machines`; `assertStateInvariants` checks unique machine ids (`engine/state/invariants.ts:795`) and non-negative safe-integer resale/purchase values (896-905). Ledger `cash` equals `finance.cashCents` (invariant hub).
7. **Observation / alert.** `get_machinery_status` (`tools/registry/machinery.ts:184-303`) exposes `condition`, `engineHours`, `delivered`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `calibrationDays`, `attachmentId`, `laidUp`.
8. **Ledger / NAV settlement.** `postLedgerEntry` via `applyEffects` posts the purchase/lease cash leg once; `scoreFarmRun` sums `machine.resaleValueCents` into the `machinery` NAV bucket (`engine/scoring.ts:461-462`, buckets 452-518).
9. **Exact source symbols**: all symbols listed in the evidence matrix. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One `buy_machine`, one `lease_machine`; catalog ID unique by parser guard. |
| Reachable | Pass | No lead for the planter; the 1,800,000¢ new / 40,500¢ lease catalog prices are registered through the public tool and the cash check is a specific rejection. |
| Executed | Pass | Handler posts ledger and appends machine; no shadow registration. |
| Effective | Pass | Cash debited once, machine present, resale basis set. |
| Observable + recoverable | Pass | `get_machinery_status` discloses the acquired machine and delivery status. |
| Settled + durable | Pass | Ledger-balanced posting; machine values guarded by invariants; resale persists. |
| Repeatable + economical | Pass (technical) | A second purchase uses a distinct machine id or is rejected `DUPLICATE_MACHINE`; economics not runtime-verified. |

**Stage finding links:** none at Critical/High; F-10 (Low) concerns the location of `dieselQuoteCentsPerL`, not acquisition itself.
