# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day year be reconciled through purchase/lease, maintenance, repairs, lay-up and discarded milk against shipped milk receipts and ending NAV; does a second year persist condition, mastitis history and withdrawal state; do guard paths hold; and is the parlor profitable?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick entry | `src/farmbench/engine/tick.ts#runTick` | source-verified | Confirmed |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Confirmed |
| Mastitis/withdrawal persist | `state.livestock` herd fields | source-verified | Confirmed |
| Parlor condition persists | `state.machinery.machines` | source-verified | Confirmed |
| Consolidated crew observation | absent | source-verified | **MP-M1** |
| Profitability | not computed; no run | not run | Not verified |

## Full trace

1. **Public tools** - acquisition through disposal.
2. **Schema** - action-specific.
3. **Handler** - see stages 1-11.
4. **Engine mutation** - persisted machine, herd, inventory, ledger.
5. **Scheduler/Night** - wear, service, mastitis, tank.
6. **Observation** - herd and machine status.
7. **Ledger/NAV** - milk receipts, wages, maintenance, repair, lay-up, sale.
8. **Invariants** - asset and herd bounds.

## Source-verified specifics and gaps

- Durability is structurally sound and guard paths fail safely.
- **MP-M1**: the agent has no single parlour-crew view (hours needed, workers qualified, session occupancy) despite the fields existing separately.
- **Economic viability is not established**: no 365-day seed was run, and the prompt correctly forbids inferring profitability from a generic dairy margin.
