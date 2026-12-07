# Stage 1 - Identity, catalog and acquisition

## Stage question

Does `combine_class9` load once as a T2 combine (absent from the starting fleet) with `harvest`/`unload_grain`/`transport_machine`, a 420 bu tank, a 700 L fuel tank and 45 L/h burn; does `buy_machine` enforce 24,000,000 c new / 12,600,000 c used / 540,000 c lease with a 35-day lead that cannot be bypassed and mint used at condition 58 / 2000 h; and do cash, inventory and NAV post once?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | committed-artifact | One catalog row; one registration per tool. |
| Reachable | Pass (with prerequisite) | source-verified | T2 requires `equipment_training` (`machineTierAllowedFor`), granted by `manage_workforce action:certify`; the used price is affordable at 10,000,000 c opening cash. |
| Executed | Pass | source-verified | `buyMachine` posts the ledger pair and appends the machine with the catalog tank. |
| Effective | Pass | source-verified | 35-day lead sets `availableYearIndex/Day`; `machineDelivered` gates binding until then. |
| Observable & recoverable | Pass | source-verified | Status shows delivered/available day and lead; `cancel_machine_order` reverses. |
| Settled & durable | Pass | source-verified | One purchase posting; NAV via `scoreFarmRun`. |
| Repeatable & economical | Not verifiable | source-verified wiring | Blocked from a second purchase once owned (`duplicateEquipmentAcquisition`); profitability is runtime. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Row: T2, 420 bu, 45 L/h, 700 L, 7 ac/h, lead 35 | `src/farmbench/catalog/data/equipment.json:223-248` | committed-artifact | Confirmed |
| Prices 24,000,000 / 12,600,000 / 540,000 | `equipment.json:237-239` | committed-artifact | Confirmed |
| Absent from starting fleet | `equipment.json:1001-1062` (no class-9 row) | committed-artifact | Confirmed |
| T2 certificate gate | `src/farmbench/engine/equipment-acquisition.ts:38-50` (`machineTierAllowedFor`); `registry/machinery.ts:842-854` | source-verified | Wired |
| Lead from catalog | `registry/machinery.ts:882`; `src/farmbench/engine/machinery.ts:652-669` | source-verified | Wired |
| Lead past horizon refused | `registry/machinery.ts:959-974` (`LEAD_TIME_EXCEEDS_HORIZON`) | source-verified | Wired |
| Used condition 58 / 2000 h | `registry/machinery.ts:1154-1156`; `machinery.ts:639` | source-verified | Wired |
| Delivery gates binding | `machinery.ts:694-702` (`machineDelivered`) | source-verified | Wired |
| NAV includes machine | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |

## Full trace

- Public tool: `buy_machine`/`lease_machine` (`registry/machinery.ts:820`,`:1653`); certification via `manage_workforce`.
- Handler: tier check (`:842`), price (`:879-881`), lead (`:882`), horizon check (`:959-974`), ledger post (`:1235-1252`), `buyMachine`.
- Engine mutation: machine with `grainTankCapacityBu: 420`, `fuelCapacityL/TankL: 700`, `availableYearIndex/Day` 35 days out.
- Scheduler/Night: `machineDelivered` gates binding; `applyDeliveryNotices` announces arrival.
- Observation: `get_machinery_status`.
- Ledger/NAV: equipment debit / cash credit.
- Invariants: machine fields validated.

## Source-verified specifics

- Used price is 52.5% of new; lease is 2.25% of new per month.
- A used class-9 listing is immediate (lead 0), so the 35-day lead is only for a new unit.
- The T2 certificate can also be satisfied by an employed worker with `equipment_training`.

## Gaps

- **C9-F03 (Low)**: the T2 certification prerequisite is a real early-game gate; the prompt phrases it only generically.
