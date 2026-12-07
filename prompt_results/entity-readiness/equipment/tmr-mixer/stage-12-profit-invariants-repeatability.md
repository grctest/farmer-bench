# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day year be reconciled through purchase/lease, diesel, maintenance, repairs, lay-up and lost milk, then milk receipts and ending NAV; does a second year persist wear, condition, service history and feed state; do guard paths hold under `assertStateInvariants`, `postLedgerEntry` and `runTick`; and is the wagon profitable?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick entry | `src/farmbench/engine/tick.ts#runTick` | source-verified | Confirmed |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Confirmed |
| Machine state persists | `state.machinery.machines` (condition, hours, service) | source-verified | Confirmed |
| Ration lot persists | `state.inventory` (`tmr-ration` with `tmrMix`) | source-verified | Confirmed |
| Profitability | not computed; no run | not run | Not verified |

## Full trace

1. **Public tools** - acquisition through disposal.
2. **Schema** - action-specific.
3. **Handler** - see stages 1-11.
4. **Engine mutation** - persisted machine, herd, inventory, ledger.
5. **Scheduler/Night** - wear, service, cold, lay-up.
6. **Observation** - `buildObservation` TMR block.
7. **Ledger/NAV** - all cost and revenue channels.
8. **Invariants** - asset and lot bounds.

## Source-verified specifics and gaps

- Durability is structurally sound.
- Guard paths fail safely.
- **Economic viability is not established**: no 365-day seed was run, and **TMR-H1** would overstate the wagon's apparent return in any such run by granting milk yield without feed consumption.
