# Stage 1 — Identity, catalog and acquisition (`chisel_plow_12ft`)

**Stage verdict: Fully functional.** Evidence: source-verified + committed-artifact; no runtime probe.

## Claim under test

Exactly one catalog row for `chisel_plow_12ft` / "Chisel plow (12 ft)", a tillage T1 implement with `till` in `EQUIPMENT_OPERATIONS`, prices 1,400,000¢ new / 735,000¢ used / 31,500¢ lease, 0-day lead, 3.7 m, 150 hp required; a used purchase arrives condition 58 with 2,000 h; the opening fleet unit is condition 60 with a 600,000¢ resale anchor; `buyMachine`/lease debit cash once and make the plow immediately available.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One catalog row; parser rejects duplicate ids and starting-fleet duplicates; `EQUIPMENT_OPERATIONS` contains `till` | `catalog/data/equipment.json#machines[chisel_plow_12ft]`, `catalog/equipment.ts#parseEquipmentCatalog` L191–224, `#EQUIPMENT_OPERATIONS` L8–30 | source-verified + committed-artifact | Pass |
| Reachable | `buy_machine`/`lease_machine` are provider-visible machinery-domain tools; tier gate only affects T2/T3, so T1 is always acquirable | `tools/registry/machinery.ts#machineryToolEntries` buy L831, lease L1681; `engine/equipment-acquisition.ts#machineTierAllowedFor` L33–45 | source-verified | Pass |
| Executed | Buy handler appends the machine, posts cash/ledger once; used units mint condition 58, hours 2,000, full basis = new price; 0-day lead → `availableOrdinal = today` | `tools/registry/machinery.ts` L1162–1196; `engine/equipment-acquisition.ts#buyMachine` L48–75; `engine/machinery.ts#machineAvailableOrdinal` L699, `#USED_MACHINE_CONDITION` L654 | source-verified | Pass |
| Effective | Cash debited once (`cashAlreadyPosted` avoids a second debit); lead time 0 makes `machineDelivered` true immediately | `equipment-acquisition.ts#buyMachine` L54–74; `machinery.ts#machineDelivered` L710–718 | source-verified | Pass |
| Observable | `get_machinery_status` publishes catalog row incl. working width/speed/acres-per-hour, condition, hours, resale and full-condition basis | `tools/registry/machinery.ts#machineryToolEntries` L638–690, L814 | source-verified | Pass |
| Settled | Purchase basis recorded through `recordPurchaseBasis`; the machine's resale is recomputed from the stable basis | `equipment-acquisition.ts#buyMachine` L60–74; `machinery.ts#fullConditionValueCents` L501 | source-verified | Pass |
| Repeatable | A second buy of the same equipment id now returns `DUPLICATE_EQUIPMENT` (see Resolved below) | `tools/registry/machinery.ts#duplicateEquipmentAcquisition` L593–600, buy call L963–969 | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `buy_machine` (`tools/registry/machinery.ts` L831) and `lease_machine` (L1681); `get_machinery_status` (L638). The buy schema admits `used`, `recommendationId` and factory `options` through `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` L1365–1375.
- **Registration / availability predicate:** one `machineryToolEntries` array; `tools/registry.ts#TOOL_BY_NAME` throws on any duplicate name at construction (L908–912), so no shadow buy exists. T1 has no qualification gate (`machineTierAllowedFor` L34).
- **Handler:** buy handler L963–1200; duplicate guard L963, cash guard L1146, mint L1165–1196.
- **Engine mutation:** `buyMachine` L48–75 appends to `state.machinery.machines` and debits `finance.cashCents`; used units at L1169–1171 receive condition 58 / 2,000 engine and last-service hours.
- **Scheduler / Night caller:** none at acquisition; delivery notices read `machineAvailableOrdinal` (`machinery-system.ts#applyDeliveryNotices`), and with lead 0 the unit is delivered on day 0.
- **Persisted state / invariants:** `MachineState` on `state.machinery.machines`; `dispatcher.ts` L1618–1625 calls `assertStateInvariants` on post-invoke state.
- **Observation / alert:** `get_machinery_status` L685–687 publishes `workingWidthM`, `workingSpeedKph`, `acresPerHour`; CAP-OBS is resolved.
- **Ledger / NAV:** `recordPurchaseBasis`; NAV fold sums `machine.resaleValueCents` (`engine/scoring.ts` L780–783).
- **Exact source symbols:** `catalog/data/equipment.json` L304–329 (row), L1051–1055 (starting fleet); `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`; `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `tools/registry/machinery.ts#machineryToolEntries`, `#duplicateEquipmentAcquisition`.

## Source-derived arithmetic

Catalog row: `purchase_price_cents = 1,400,000`, `used_price_cents = 735,000`, `lease_cents_per_month = 31,500`, `lead_time_days = 0`, `required_power_hp = 150`, `working_width_m = 3.7`, `capabilities = ["till"]`. Starting fleet: condition 60, `engine_hours = null`, `resale_value_cents = 600,000`. New-unit lease over 12 months = 31,500 × 12 = 378,000¢ (`leaseMachineCostCents` L102). All values are committed-artifact plus parser validation; no runtime success is claimed.

## Resolved since prior audit

- **CH-DUP-BUY (prior Medium, now resolved):** `duplicateEquipmentAcquisition` (L593–600) now scans all owned machines with `item.equipmentId === equipmentId` and no longer contains `if (opened === true) return false;`, so a second `buy_machine`/`lease_machine` of `chisel_plow_12ft` is refused with `DUPLICATE_EQUIPMENT` naming `sell_machine`. Not re-reported as open.
- **COMMON-06 (resolved per prompt):** `recommendationId` is admitted with its snake_case alias in `input-schema-fallbacks.ts` L1366–1373.
- **CAP-OBS (resolved per prompt):** status publishes working width/speed/acres-per-hour (L685–687).

## Findings

None open in this stage. The used-basis NAV consequence of acquisition is tracked as CH-USED-NAV in [stage 10](10-resale-auction-nav.md) and [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
