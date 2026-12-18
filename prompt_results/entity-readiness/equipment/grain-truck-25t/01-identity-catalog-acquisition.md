# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional**
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 1.1 | `grain_truck_25t` loads once, name/tier/kind correct | `catalog/data/equipment.json#250-275`; `catalog/equipment.ts#parseEquipmentCatalog` (ID uniqueness `#197-204`) | Pass | committed-artifact + source-verified |
| 1.2 | Capabilities `haul`, `unload_grain`, `transport_machine` admitted | `EQUIPMENT_OPERATIONS#8-30` includes all three; `MachineSchema#144-148` union | Pass | source-verified |
| 1.3 | `validateMachine` admits the truck | `catalog/equipment.ts#227-259` (no header/tractor-mounted rule applies) | Pass | source-verified |
| 1.4 | Prices 4,000,000c new / 2,100,000c used / 90,000c lease-month; 7-day lead | `equipment.json#264-273`; `machinery.ts#equipmentLeadTimeDays#668-685` returns catalog 7 | Pass | committed-artifact + source-verified |
| 1.5 | `get_machinery_status` shows condition/hours/payload/fuel/quote | `tools/registry/machinery.ts#638-824` (`condition`, `engineHours`, `payloadTons#789`, `configure#795`, `saleQuoteCents#816`) | Pass | source-verified |
| 1.6 | Used unit minted at condition 58 / 2,000 h, distinct id | `machinery.ts#USED_MACHINE_CONDITION=58#654`; `machinery.ts buy handler#1165-1196` (`nextMachineId#906`) | Pass | source-verified |
| 1.7 | 2,200,000c anchor consumed by NAV, not a dead notice | `scenario.ts#586-640` divides anchor by condition into `fullConditionValueCents` and calls `withRecomputedResale`; `scoring.ts#780-783` sums `machine.resaleValueCents` | Pass (resolved since prior audit) | source-verified |

## Complete trace

- **Public tool / action + schema.** `get_machinery_status` (`machinery` domain, action `status`, phase `*`); `buy_machine` (`machinery`, `buy`, `M/A/E`); `lease_machine` (`machinery`, `lease`, `M/A/E`); `sell_machine` (`machinery`, `sell`, `M/A/E`). Schemas are generated closed fallback schemas (`registry.ts#TOOL_REGISTRY#844-905`); `recommendationId` is admitted via `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS#1365-1375` (COMMON-06 resolved).
- **Registration and availability.** One registry source file per name (verified by cross-check); `TOOL_BY_NAME` uniqueness assertion `registry.ts#907-917`; `providerVisibleTools#968-970`; `availableToolsForState#1054-1088` applies phase/domain predicates; all four are phase `*` or `M/A/E` with no hidden prerequisite.
- **Handler.** `buy_machine` handler `machinery.ts#837-1311`: catalog lookup, tier gate `machineTierAllowedFor#853`, used-price gate `#868-876`, machine id issued from `nextMachineId#906` (caller `machineId` echoed in `ignoredArgs#912-915`), horizon lead check `#972-985`, cash check `#1146-1156`, ledger post `#1250-1267`, `buyMachine` `#1268-1270`.
- **Engine mutation.** `equipment-acquisition.ts#buyMachine#48-75` appends the machine and debits cash once with `cashAlreadyPosted`; `sellMachine#78-99` removes it; `leaseMachineCostCents#102-107` = monthly × 12 (`machinery.ts#1869`, `#1923`). Used-unit resale is minted at `realisticResaleValueCents` (`machinery.ts#1178-1196`), not a second haircut.
- **Scheduler / Night caller.** Acquisition helpers are tool-driven (`equipment-acquisition.ts#1` marks them intentionally not tick-driven); `applyDeliveryNotices` (`machinery-system.ts#687`, `#2233`) emits `MACHINE_DELIVERED` on the 7-day arrival; `machineDelivered#710-718` gates binding.
- **Persisted state and invariants.** Machine state (`machineId`, `condition`, `engineHours`, `lastServiceEngineHours`, `fullConditionValueCents`, `resaleValueCents`, `leadTimeDays`, `availableDay`) persisted in `state.machinery.machines`; `assertStateInvariants` runs after invoke (`dispatcher.ts#1618-1625`) and after tick (`tick.ts#116-118`); machine id uniqueness and work-order references checked in `state/invariants.ts#1363, #934-940`.
- **Observation / alert.** `get_machinery_status` publishes catalog prices/lead (`#673-690`), delivered/available day (`#712-718`), both `catalogResaleAnchorCents` (2,200,000c) and `resaleValueCents` (165,000c), plus `saleQuoteCents` and `fullConditionValueCents` (`#809-821`); delivery notice names the lead time.
- **Ledger / NAV settlement.** Buy posts `equipment` debit / `cash` credit for price + options (`#1250-1267`); `recordPurchaseBasis` stamps purchase basis; NAV sums `machine.resaleValueCents` (`scoring.ts#780-783`). Opening truck arithmetic (source-derived): anchor 2,200,000c → full basis `round(2,200,000×100/60)=3,666,667c` → condition-applied 2,200,000c → wear `min(0.6,6500/5000)=0.6`, age `floor(6500/1000)=6` → aging `0.3` → `220,000c × 0.75 = 165,000c` NAV/sale quote. Used unit: `4,000,000×0.58=2,320,000c`, wear `0.4`, age `0.1`, haircut `0.75` → `870,000c` NAV and immediate sale quote.
- **Exact source symbols.** `catalog/equipment.ts#parseEquipmentCatalog#191-224`, `#EQUIPMENT_OPERATIONS#8-30`, `#validateMachine#227-259`; `catalog/data/equipment.json#250-275, #1039-1043`; `engine/machinery.ts#equipmentLeadTimeDays#668-685`, `#USED_MACHINE_CONDITION#654`, `#realisticResaleValueCents#580-595`; `engine/equipment-acquisition.ts#buyMachine#48-75`; `engine/scenario.ts#586-640`; `engine/transaction-friction.ts#appraisalResaleCents#122-137`; `tools/registry/machinery.ts#638-824, #837-1311, #1681-1924`; `engine/scoring.ts#780-783`.
- **Evidence class.** source-verified for all handler/engine/NAV claims; committed-artifact for catalog values.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level; second-cycle runtime not re-probed).

The earlier TR-OPEN-RESALE and TR-USED-NAV defects are resolved in current source; see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit). A stale `lat.md/scoring.md` statement is recorded as TR-SCORING-DOC.

Back to the [pack index](README.md).
