# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day combine year be reconciled through purchase/lease, fuel, rotor/cracked-grain loss, rock damage, maintenance, repair, lay-up and sale/auction, then through graded bushels, receivables and NAV; do hours, condition and the 365-day calibration clock persist into a second season; and do `assertStateInvariants` and `scoreFarmRun` include the asset and its losses?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | All tools present. |
| Reachable | Pass | source-verified | Opening state supports a harvest year. |
| Executed | Pass | source-verified | Wiring traced through each stage. |
| Effective | Pass | source-verified | Losses, fuel, wear and sale all change persisted state. |
| Observable & recoverable | Pass | source-verified | Notices and status cover each failure. |
| Settled & durable | Pass | source-verified | `assertStateInvariants` runs post-invoke (`runner/dispatcher.ts:1520`) and on each tick (`engine/tick.ts:117`); `scoreFarmRun` prices machinery NAV. |
| Repeatable & economical | **Not verifiable** | none | No fixed-seed run was executed. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Invariants include the asset | `src/farmbench/engine/state/invariants-foundation.ts:330-345` | source-verified | Wired |
| Invariants at dispatch boundary | `src/farmbench/runner/dispatcher.ts:1520` | source-verified | Wired |
| Scoring includes machinery | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |
| Calibration clock persists | `machine.calibrationDays['combine']` ordinal | source-verified | Wired |
| Hours/condition persist | machine fields; `applyMachineOdometer` unconditional | source-verified | Wired |
| Profitability | requires a fixed-seed run | none | Unproven |

## Full trace

- A season reconciles as: cash out (purchase/lease, fuel, maintenance, repair, lay-up) against cash in (graded bushels sold, or the machine's sale/auction) plus the change in NAV (machine resale + inventory + receivables).
- Each leg has a source-verified writer: `buy_machine`, `refuel`, `runScheduledMaintenance`, `repair_machine`, `lay_up_machine`, `sell_machine`/auction, and the harvest/sale chain.
- Invariants and scoring run at the dispatch and tick boundaries.

## Source-verified specifics

- The 365-day combine calibration interval is `CALIBRATION_INTERVAL_DAYS['combine'] = 365`, and the stamp is an absolute day ordinal, so it survives a year boundary.

## Gaps

- Economic viability is **not established**. A fixed-seed run with an authorised provider is required; none was performed here.
- The grain-tank desync (C7-F01) can also distort a multi-season reconciliation because a stale tank blocks harvest.
