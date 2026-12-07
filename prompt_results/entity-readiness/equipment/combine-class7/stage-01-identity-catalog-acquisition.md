# Stage 1 - Identity, catalog and acquisition

## Stage question

Does `combine_class7` load once as a T1 combine with `harvest`/`unload_grain`/`transport_machine`, a 350 bu tank, a 500 L fuel tank and 32 L/h burn; is it admitted by `validateMachine` and the starting fleet; and does `buy_machine` enforce 9,500,000 c new / 4,987,500 c used / 213,750 c lease with a 14-day lead, mint used at condition 58 / 2000 h, and consume the 5,500,000 c starting resale through NAV?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | committed-artifact | One catalog row; one `buy_machine`/`lease_machine`/`get_machinery_status` registration each. |
| Reachable | Pass | source-verified | T1 needs no operator certificate (`machineTierAllowedFor` returns true for non-T2/T3); 10,000,000 c opening cash covers the used price. |
| Executed | Pass | source-verified | `buyMachine` posts the equipment/cash ledger pair and appends the machine; used units are stamped condition 58 / 2000 h. |
| Effective | Pass | source-verified | Price, lead time, condition, hours, tank capacity and grain tank capacity all come from the catalog row, never the caller. |
| Observable & recoverable | Pass | source-verified | `get_machinery_status` publishes condition, hours, delivered/available day, lead time and prices; `cancel_machine_order` reverses an undelivered order. |
| Settled & durable | Pass | source-verified | Purchase posts once; starting resale feeds NAV through `scoreFarmRun`'s machinery bucket. |
| Repeatable & economical | Not verifiable | source-verified wiring | A second acquisition is blocked by `duplicateEquipmentAcquisition` for non-starting IDs; profitability is a runtime question. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Row: combine T1, 350 bu, 32 L/h, 500 L, 4 ac/h, lead 14 | `src/farmbench/catalog/data/equipment.json:196-221` | committed-artifact | Confirmed |
| Prices 9,500,000 / 4,987,500 / 213,750 | `equipment.json:210-212` | committed-artifact | Confirmed |
| `harvest`, `unload_grain`, `transport_machine` | `equipment.json:213`; `EQUIPMENT_OPERATIONS` `src/farmbench/catalog/equipment.ts:8-30` | committed-artifact | Confirmed |
| `parseEquipmentCatalog` loads and validates | `src/farmbench/catalog/equipment.ts:191-224` | source-verified | Wired |
| `validateMachine` admits it | `src/farmbench/catalog/equipment.ts:227-259` (private) | source-verified | Wired (not exported) |
| Starting fleet condition 60, 4100 h, 5,500,000 c | `equipment.json:1021-1025`; `src/farmbench/engine/scenario.ts:590-613` | committed-artifact | Confirmed |
| Starting tank 500 L | `scenario.ts:592,606-612` via `fuelCapacityFor` | source-verified | Confirmed |
| Buy price and lead from catalog | `src/farmbench/tools/registry/machinery.ts:879-882` | source-verified | Wired |
| Used mints at condition 58 / 2000 h | `machinery.ts:1154-1156`; `USED_MACHINE_CONDITION` `src/farmbench/engine/machinery.ts:639` | source-verified | Wired |
| Used listing is immediate (lead 0) | `registry/machinery.ts:882` | source-verified | Wired |
| Grain tank capacity stamped at purchase | `registry/machinery.ts:1208-1212` | source-verified | Wired |
| Starting resale consumed by NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |

## Full trace

- Public tool: `buy_machine` / `lease_machine` (`src/farmbench/tools/registry/machinery.ts:820`, `:1653`).
- Schema/registration/availability: registry entries `order 44` and `order 68`; `get_machinery_status` (`order 43`) publishes `equipmentCatalog` rows incl. lead time and prices.
- Handler: `buy_machine` resolves the catalog row (`:829`), checks tier (`:842`), computes `costCents` (`:879-881`) and `leadTimeDays` (`:882`), rejects a lead past the horizon (`:959-974`), posts equipment/cash (`:1235-1252`) and calls `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:53`).
- Engine mutation: machine appended with `condition`, `engineHours`, `grainTankCapacityBu`, `fuelCapacityL`, `fuelTankL`, calibration stamp and (new only) `availableYearIndex/Day`.
- Scheduler/Night: `machineDelivered` (`src/farmbench/engine/machinery.ts:694`) gates binding until the lead elapses; `applyDeliveryNotices` emits `MACHINE_DELIVERED`.
- Observation: `get_machinery_status` (`registry/machinery.ts:685-812`).
- Ledger/NAV: equipment debit / cash credit; `scoreFarmRun` sums `machine.resaleValueCents` into NAV.
- Invariants: `assertStateInvariants` validates machine fields (`src/farmbench/engine/state/invariants-foundation.ts:330-345`).

## Source-verified specifics

- Used price is exactly 52.5% of new (4,987,500 / 9,500,000); lease is 2.25% of new per month.
- A used unit's resale is minted through `realisticResaleValueCents` (hours/age depreciation plus the 25% haircut), not a condition-only multiple (`registry/machinery.ts:1163-1181`).
- `cancel_machine_order` reverses an undelivered order with no cash mint (`registry/machinery.ts:1300-1440`).

## Gaps

- **C7-F05 (Low)**: `validateMachine` is private (`equipment.ts:227`), so the prompt's `#validateMachine` link is citation drift; the check does run inside `parseEquipmentCatalog`.
- No runtime probe: acquisition-to-delivery is source-verified only.
