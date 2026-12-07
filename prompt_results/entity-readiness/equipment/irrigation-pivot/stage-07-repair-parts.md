# Stage 7 - Repair and parts

## Stage question

Does `repair_machine` quote through `repairQuoteCents` and `repairNetNavCents`, with downtime of 2 or 4 days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, -1 express and -1 yard, floored at 1 day; does express cost 1.5x, yard half the cash with a parts lot and a skill >= 0.5 worker for 4 crew-hours; does NAV debit the true cost once; and is a burst pipe a repairable persisted consequence?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Parts delay 0/5/2 | `src/farmbench/engine/machinery.ts:980-986` (`repairPartsDelayDays`) | source-verified | Confirmed |
| Downtime formula, floor 1 | `machinery.ts:994-1022` (`repairDowntimeDays`) | source-verified | Confirmed |
| Express 1.5x | `machinery.ts:977` (`REPAIR_EXPRESS_MULTIPLIER`), `:1025-1037` | source-verified | Confirmed |
| Yard vendor -1 day | `machinery.ts:1012-1021` | source-verified | Confirmed |
| NAV net of repair | `machinery.ts:1082-1090` (`repairNetNavCents`) | source-verified | Confirmed |
| Repair tool exposed | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified | Confirmed |
| Burst is persisted on the field | `src/farmbench/engine/water-rights.ts:1022-1058` (`applyBurstToField`, `clearBurstFromField`) | source-verified | Confirmed |
| Burst repair tool | `src/farmbench/tools/registry/infrastructure.ts:599` (`repair_burst_pipe`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `repair_machine`, `repair_burst_pipe`.
2. **Schema** - `machineId`, `conditionGain`, `express`, `vendor`.
3. **Handler** - `repairToolEntries`; burst repair clears the stamp.
4. **Engine mutation** - condition gain, `readyTick`, parts status, burst clear.
5. **Scheduler/Night** - `completeReadyRepairs` clears `outOfService` when ready.
6. **Observation** - quote, net NAV, downtime days returned.
7. **Ledger/NAV** - one `repairs`/`cash` posting (plus parts inventory credit).
8. **Invariants** - condition bounded; `burstCostPosted` prevents double charge.

## Source-verified specifics and gaps

- The burst consequence is real state (`field.burstUntilDay`) that blocks irrigation (`PIPE_BURST_ACTIVE`) until `repair_burst_pipe` clears it, and the cost posts once.
- A rejected repair debits nothing; the quote and condition change post in one ledger entry.
- No gap found.
