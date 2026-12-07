# Stage 7 - Repair and parts

## Stage question

Do `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` produce 2- or 4-day downtime plus parts delay, express 1.5x and yard half cash with skill >= 0.5 and 4 crew-hours; is the quote payable once; does a rejected repair debit nothing; and can the wagon not mix while downtime is active?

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
| Parts delay 0/5/2 | `src/farmbench/engine/machinery.ts:980-986` | source-verified | Confirmed |
| Downtime 2/4 + adjustments, floor 1 | `machinery.ts:994-1022` | source-verified | Confirmed |
| Express 1.5x | `machinery.ts:977`, `:1025-1037` | source-verified | Confirmed |
| Yard repair half cash | `src/farmbench/tools/registry/machinery-repair.ts:250-350` | source-verified | Confirmed |
| Repair tool exposed | `machinery-repair.ts#repairToolEntries` | source-verified | Confirmed |
| Downtime blocks mixing | `src/farmbench/engine/machinery-system.ts:1035-1055` (`completeReadyRepairs`); `inputs.ts:840-860` | source-verified | Confirmed |
| Rejected repair debits nothing | handler returns `{ state, code }` before any posting | source-verified | Confirmed |

## Full trace

1. **Public tool** - `repair_machine`.
2. **Schema** - `machineId`, `conditionGain`, `express`, `vendor`.
3. **Handler** - `repairToolEntries`.
4. **Engine mutation** - condition gain, `readyTick`, parts status.
5. **Scheduler/Night** - `completeReadyRepairs`.
6. **Observation** - quote, downtime, net NAV.
7. **Ledger/NAV** - one `repairs`/`cash` posting.
8. **Invariants** - condition bounded.

## Source-verified specifics and gaps

- The wagon cannot mix while `outOfService` is true; the readiness window is persisted in `readyTick`.
- A yard repair needs a spare-parts lot and a skilled worker for 4 crew-hours, both checked by the handler.
- No gap found.
