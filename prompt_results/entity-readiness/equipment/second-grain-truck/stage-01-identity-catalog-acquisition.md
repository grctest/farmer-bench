# Stage 1 - Identity, catalog and acquisition

## Stage question

Is `grain_truck_second` a distinct ID from `grain_truck_25t` (not an alias), with `haul`/`unload_grain`/`transport_machine`; does `get_machinery_status` track it independently; and does `buy_machine` enforce 4,500,000 / 2,362,500 / 101,250 c with a 7-day lead and mint used at 58 / 2000 h, posting cash and NAV once?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | committed-artifact | One distinct catalog row; one registration per tool. |
| Reachable | Pass | source-verified | T1; not in starting fleet so `duplicateEquipmentAcquisition` allows the first purchase. |
| Executed | Pass | source-verified | `buyMachine` appends a machine with a unique `nextMachineId`. |
| Effective | Pass | source-verified | Catalog price/lead/tank; used 58/2000 h. |
| Observable & recoverable | Pass | source-verified | Status is per `machineId`. |
| Settled & durable | Pass | source-verified | One posting; NAV via scoring. |
| Repeatable & economical | Not verifiable | source-verified wiring | A second of the same ID is blocked after the first; profitability is runtime. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Distinct row, 25 t, 0.35 L/km, 300 L, lead 7 | `src/farmbench/catalog/data/equipment.json:277-302` | committed-artifact | Confirmed |
| Prices 4,500,000 / 2,362,500 / 101,250 | `equipment.json:291-293` | committed-artifact | Confirmed |
| Absent from starting fleet | `equipment.json:1001-1062` | committed-artifact | Confirmed |
| Distinct-ID duplicate rule | `src/farmbench/tools/registry/machinery.ts:602-614` (`duplicateEquipmentAcquisition`) | source-verified | Wired |
| Unique machine id | `nextMachineId` (`registry/machinery.ts:895`) | source-verified | Wired |
| Used 58 / 2000 h | `registry/machinery.ts:1154-1156` | source-verified | Wired |
| NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |

## Full trace

- Public tool: `buy_machine`/`lease_machine`; `get_machinery_status`.
- Handler: catalog lookup, tier, price/lead, horizon, ledger post, `buyMachine`.
- Engine mutation: separate `machineId`, own condition/hours/tank.
- Scheduler/Night: `machineDelivered` gates binding.
- Observation: per-machine status row.
- Ledger/NAV: equipment debit / cash credit.

## Source-verified specifics

- Because the first truck is a starting-fleet ID, `duplicateEquipmentAcquisition` returns false for it, so the agent can own both a `grain_truck_25t` and a `grain_truck_second`.
- Used price is 52.5% of new; lease is 2.25% per month.

## Gaps

- None material (the private `validateMachine` citation drift applies as elsewhere).
