# Stage 6 - Wear, service and breakdown

## Stage question

Does `applyMachineWear` add the published points per work event with cold-season factor; is service due at 100 h / 500 km with `runScheduledMaintenance` at 2% + 12,000 c; is `breakdownHazard` capped at 0.6; and does `machineWorkRateFactor` slow or stop real mixing rather than only appearing in status?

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
| Wear formula | `src/farmbench/engine/machinery.ts:276-306` | source-verified | Confirmed |
| Cold factor 4 vs 0.5 | `machinery.ts:181`; `inputs.ts:1045-1050` | source-verified | Confirmed |
| Service 100 h / 500 km | `machinery.ts:252`, `:642`, `#machineServiceOverdue` | source-verified | Confirmed |
| Maintenance cost 2% + 12,000 | `machinery.ts:267-273` | source-verified | Confirmed |
| Breakdown cap 0.6 | `src/farmbench/engine/machinery-system.ts:443-448` | source-verified | Confirmed |
| Work rate factor by condition | `machinery.ts:374-381` (`machineWorkRateFactor`) | source-verified | Confirmed |
| Grounded below 40 | `machinery.ts:636`, `#machineGrounded`; `inputs.ts:840-860` | source-verified | Confirmed |
| Wagon must be serviceable to mix | `inputs.ts:840-870` (`NO_CAPABLE_EQUIPMENT`, `SERVICE_DUE`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `mix_tmr`, `schedule_maintenance`.
2. **Schema** - `machineId`.
3. **Handler** - serviceability selection.
4. **Engine mutation** - wear, engine hours, breakdown roll.
5. **Scheduler/Night** - `runScheduledMaintenance`.
6. **Observation** - status shows condition, hours, service due.
7. **Ledger/NAV** - wear cash, maintenance debit.
8. **Invariants** - condition 0-100.

## Source-verified specifics and gaps

- The wagon is refused when grounded, out of service, laid up, service-overdue or leased-expired, so wear and service genuinely gate mixing.
- `mix_tmr` rolls breakdown on the mixing hours and can set `outOfService` with a 2-day readiness.
- No gap found.
