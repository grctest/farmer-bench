# Stage 1 - Identity, catalog and acquisition

## Stage question

Does `grain_truck_25t` load once as a T1 truck with `haul`/`unload_grain`/`transport_machine`, 25-short-ton payload, 0.35 L/km and a 300 L tank; does `get_machinery_status` show condition 60 / 6500 h / 25 t; and does `buy_machine` enforce 4,000,000 / 2,100,000 / 90,000 c with a 7-day lead, mint used at 58 / 2000 h, and consume the 2,200,000 c starting resale through NAV?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | committed-artifact | One catalog row; one registration per tool. |
| Reachable | Pass | source-verified | T1 needs no certificate; used price affordable at opening cash. |
| Executed | Pass | source-verified | `buyMachine` posts the ledger pair and appends the machine. |
| Effective | Pass | source-verified | Price, lead, payload, tank from catalog. |
| Observable & recoverable | Pass | source-verified | Status shows condition, hours, payload, delivered day. |
| Settled & durable | Pass | source-verified | One posting; NAV via scoring. |
| Repeatable & economical | Not verifiable | source-verified wiring | `duplicateEquipmentAcquisition` blocks a second of the same ID; profitability is runtime. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Row: truck T1, 25 t, 0.35 L/km, 300 L, speed 80, lead 7 | `src/farmbench/catalog/data/equipment.json:250-275` | committed-artifact | Confirmed |
| Prices 4,000,000 / 2,100,000 / 90,000 | `equipment.json:264-266` | committed-artifact | Confirmed |
| Capabilities | `equipment.json:267` | committed-artifact | Confirmed |
| Starting 60 / 6500 h / 2,200,000 c | `equipment.json:1038-1043`; `src/farmbench/engine/scenario.ts:590-613` | committed-artifact | Confirmed |
| Buy price/lead | `src/farmbench/tools/registry/machinery.ts:879-882` | source-verified | Wired |
| Used 58 / 2000 h | `registry/machinery.ts:1154-1156` | source-verified | Wired |
| NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |

## Full trace

- Public tool: `buy_machine`/`lease_machine`; `get_machinery_status`.
- Handler: catalog lookup, tier check, price/lead, horizon check, ledger post, `buyMachine`.
- Engine mutation: machine with `fuelCapacityL/TankL: 300`.
- Scheduler/Night: `machineDelivered` gates binding.
- Observation: status incl. `payloadTons`.
- Ledger/NAV: equipment debit / cash credit.
- Invariants: machine fields validated.

## Source-verified specifics

- Used price is 52.5% of new; lease is 2.25% per month.
- The starting truck is a distinct instance from a newly bought used unit.

## Gaps

- Invalid `validateMachine` citation (private) as in the combine audits.
