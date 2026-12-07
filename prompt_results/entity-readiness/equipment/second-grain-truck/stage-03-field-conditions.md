# Stage 3 - Best and worst field conditions

## Stage question

Under mud/frozen/forced conditions, does `applyMachineWear` apply the multipliers per truck, does `machineGrounded` stop travel, and is fuel debited from distance at 0.35 L/km against each tank (so two trucks double the fuel line)?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Weather from route seam. |
| Reachable | Pass | source-verified | Trafficability disclosed. |
| Executed | Pass | source-verified | Night pass runs per machine. |
| Effective | Pass | source-verified | Each truck's condition and tank change independently. |
| Observable & recoverable | Pass | source-verified | Notices per machine. |
| Settled & durable | Pass | source-verified | Persisted per machine. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic per machine id. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Wear formula per machine | `src/farmbench/engine/machinery.ts:276-306` | source-verified | Confirmed |
| Mud/frozen/forced | `machinery.ts:173-216` | source-verified | Confirmed |
| Cold multiplier 4 | `machinery.ts:181`; `machinery-system.ts:449-451` | source-verified | Confirmed (prompt says 2) |
| Distance fuel per machine | `machinery-system.ts:800-835` | source-verified | Wired |
| 300 L tank | `equipment.json:301` | committed-artifact | Confirmed |

## Full trace

- Engine mutation: the Night `map` runs for every machine, so each truck draws its own tank and accrues its own wear.
- Observation: per-machine notices.
- Ledger/NAV: fuel posting per order.

## Source-verified specifics

- Two trucks each burn their own 0.35 L/km line, so the fuel cost genuinely doubles with tonnage (subject to the one-way gap).

## Gaps

- **S2-F02 (Medium)**: one-way distance per load.
- **S2-F05 (Low)**: cold multiplier 4; no 6-exposure cap.
