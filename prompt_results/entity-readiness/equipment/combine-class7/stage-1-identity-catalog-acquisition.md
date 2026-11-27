# Stage 1 — Identity, catalog and acquisition — Combine (used class 7) (`combine_class7`)

Gate classification: **Fully functional (Exposed/Reachable/Executed/Effective)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: catalog row combine_class7 — T1, T1 combine, 32 L/h, 500 L, harvest + unload_grain + transport_machine | `catalog/data/equipment.json` |
| source-verified: catalog load and operation union | `catalog/equipment.ts#parseEquipmentCatalog:177, #EQUIPMENT_OPERATIONS:8` |
| source-verified: machine validation at catalog load | `catalog/equipment.ts#validateMachine:213` |
| source-verified: status tool | `tools/registry/machinery.ts#machineryToolEntries:694 (get_machinery_status)` |
| source-verified: acquisition/lease/sale helpers | `engine/equipment-acquisition.ts#buyMachine:53, #leaseMachineCostCents:107, #sellMachine:83` |
| source-verified: starting fleet: condition 60 / 4,100 h / 5,500,000¢ resale | `catalog/data/equipment.json#starting_fleet` |

## Full implementation trace

**Public tool/action.** `buy_machine` (machine tool entry `tools/registry/machinery.ts#machineryToolEntries:864`), `get_machinery_status` (:694), `sell_machine` (:1493). Catalog authority is `catalog/data/equipment.json` row `combine_class7` — `Combine (used class 7)`, `T1`, `T1 combine`, 32 L/h, 500 L tank, capabilities `harvest + unload_grain + transport_machine`; starting fleet: condition 60 / 4,100 h / 5,500,000¢ resale.

**Schema/registration.** One entry per name asserted by `TOOL_REGISTRY`; provider-visible via `registry.ts#providerVisibleTools:736` / `#exportToolSchemas:802`; closed generated schemas plus declared aliases. No placeholder entry.

**Availability.** `registry.ts#availableToolsForState:714` filters by phase/domain; machine tools are `M/A/E`, status `*`. Tier access is state-derived through `machineTierAllowedFor` (`equipment-acquisition.ts:38`); cash and delivered-state gates are handler-side.

**Handler → engine mutation.** `buy_machine` resolves the catalog row, charges new 9,500,000¢ / used 4,987,500¢ / lease 213,750¢ per month from state, stamps `availableYearIndex`/`availableDay` from the published 14-day-day lead (`machinery.ts#dayOrdinal:545`), and mints a used unit at `USED_MACHINE_CONDITION` 58 and 2,000 h (`machinery.ts:1192`) with resale via `realisticResaleValueCents` (`machinery.ts:1197`). `buyMachine` (`equipment-acquisition.ts:53`) adds the asset and records purchase basis; ledger posting recomputes cash once.

**Scheduler/Night.** Delivery is gated by `machineDelivered` (`machinery.ts:567`); expired leases are repossessed at Night by `repossessExpiredLeases` (`machinery-system.ts`).

**Persisted state/invariants.** Machine condition, engine hours, full-condition value basis, resale, tank and delivered stamp persist; `invariants-foundation.ts` bounds condition and tank fields.

**Observation/alert.** `get_machinery_status` publishes condition, hours, cold-start risk (`machinery.ts:800-804` uses `coldStartFailureRisk(machine.winterDiesel === true, freezing)`, matching the Night roll) and delivery/lease stamps.

**Ledger/NAV/settlement.** Acquisition posts equipment↔cash once; NAV reads `resaleValueCents` via `scoreFarmRun`; a used unit is minted at the engine sale-quote basis so NAV cannot be inflated at purchase.

## Conclusion

Catalog identity, all three prices, the 14-day-day lead and the used mint are state-derived and live. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
