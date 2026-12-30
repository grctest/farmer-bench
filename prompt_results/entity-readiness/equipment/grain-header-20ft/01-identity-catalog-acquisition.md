# 1. Identity, catalog and acquisition

## Scope

`grain_header_20ft` / "Grain header (20 ft)": combine-mounted 6.1 m harvest
header, six-crop scope, three distinct price fields, 7-day lead, opening
condition 60 / 800000¢ resale, unique acquisition and cash debit.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Catalog row exists once and is distinct from `corn_header_8row` | `src/farmbench/catalog/data/equipment.json` rows for `grain_header_20ft` and `corn_header_8row`; `parseEquipmentCatalog` duplicate-id map | source-verified | pass |
| id/name/kind/mount/width/speed/scope | `equipment.json`: `kind: "header"`, `mount: "combine"`, `working_width_m: 6.1`, `working_speed_kph: 8`, `crop_scope: [soybean, winter_wheat, oats, barley, canola, dry_bean]` | source-verified | pass |
| Three price figures are distinct fields, not aliases | `purchase_price_cents: 2800000`, `used_price_cents: 1470000`, `lease_cents_per_month: 63000`, `lead_time_days: 7` | source-verified | pass |
| Catalog loader rejects a malformed header | `equipment.ts#validateMachine`: header must have `mount === "combine"` and a non-empty `crop_scope` | source-verified | pass |
| 7-day lead produces dated delivery | `equipmentLeadTimeDays` (`machinery.ts:663`) reads `lead_time_days`; `buy_machine` stores `availableYearIndex`/`availableDay`; `machineDelivered` compares `dayOrdinal` | source-verified | pass |
| New order that cannot arrive in the 365-day run is refused | `registry/machinery.ts#buy_machine` `LEAD_TIME_EXCEEDS_HORIZON` | source-verified | pass |
| Opening condition 60 and 800000¢ resale persisted | `equipment.json` `starting_fleet` row; `scenario.ts#buildStartingState` derives `fullConditionValueCents` and calls `withRecomputedResale` | source-verified | pass |
| Acquisition debits cash once and adds one uniquely identified header | `buy_machine` → `applyEffects` posting `equipment` debit / `cash` credit → `buyMachine` (`equipment-acquisition.ts:49`); `nextMachineId` (`core/ids.ts:251`) issues the id; caller-supplied `machineId` is ignored and echoed | source-verified | pass |
| Second purchase cannot mint or bypass lead | `duplicateEquipmentAcquisition` (`registry/machinery.ts:600`) refuses with `DUPLICATE_EQUIPMENT`; replay marker returns `idempotentReplay: true` | source-verified | pass |
| Lease price restored | `lease_machine` (`registry/machinery.ts:1802`) reads `lease_cents_per_month` through `leaseMachineCostCents`; 12 months, expiry repossessed by `repossessExpiredLeases` | source-verified | pass |
| T1 tier needs no prerequisite certification | `machineTierAllowedFor` (`equipment-acquisition.ts:34`) allows non-T2/T3 | source-verified | pass |
| Read/market phase surface | `get_machinery_status` (phase `*`) publishes equipment catalog prices, lead times, crop scope, and the starting anchor | source-verified | pass |
| Committed acceptance expectations | `tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts` F-01 | committed-artifact | expectation only |

## Full trace

- **Exposed tool/action:** `get_machinery_status` (order 43), `buy_machine`
  (order 44, `domain: machinery`, `action: buy`), `lease_machine` (order 68),
  `sell_machine` (order 45). None are placeholders; `isAgentAdmitted` is true
  and `availableToolsForState` admits them in `M/A/E` (status in every phase).
- **Schema:** `buy_machine` schema accepts `equipmentId` and `used`; unknown
  equipment fails `UNKNOWN_EQUIPMENT`, used with no used price fails
  `USED_UNAVAILABLE`. `recommendationId` is admitted via
  `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **Handler:** `src/farmbench/tools/registry/machinery.ts` `buy_machine` and
  `lease_machine`.
- **Engine mutation:** `buyMachine` appends a `MachineState` with unique
  `machineId`, writes `recordPurchaseBasis`, and `applyEffects` posts
  `equipment` debit / `cash` credit. The starting fleet row is transformed by
  `scenario.ts#buildStartingState` with `withRecomputedResale`.
- **Persisted state / invariants:** `machinery.machines` unique ids
  (`invariants.ts` id uniqueness), `fullConditionValueCents`,
  `resaleValueCents`, `availableYearIndex`/`availableDay`, `leadTimeDays`.
- **Observation/alert:** `get_machinery_status` returns catalog rows plus each
  machine's condition/resale/available day; `get_starting_state` (scenario) shows
  the opening fleet.
- **Ledger/NAV settlement:** `postLedgerEntry` once per purchase (idempotency
  marker `equipment_order:*`); NAV via `scoring.ts` sums `machine.resaleValueCents`.
- **Evidence class:** source-verified; runtime not probed.

## Stage verdict

**Fully functional (source-verified).** Identity, price labelling, lead time,
opening values and single-debit acquisition are all wired. No defect found at
this stage. Binding ownership belongs to Stage 2 (GH-03).
