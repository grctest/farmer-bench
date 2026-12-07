# Stage 12 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day year be reconciled through the 12,000,000 c purchase, fuel and water costs, maintenance, repair, lay-up and sale, weighed against the yield recovered by relieving water stress; does a second season persist hours, condition, service clock and winterisation state; do guard paths fail safely; and do `assertStateInvariants` and `scoreFarmRun` include the asset and its field effect?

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
| Scoring includes machinery and field effect | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Confirmed |
| Machine state persists across years | `state.machinery.machines` with engineHours/condition/layUpYearIndex | source-verified | Confirmed |
| Winterisation state persists | `field.winterisedYearIndex`/`winterisedDay` | source-verified | Confirmed |
| Profitability | not computed; no run performed | not run | Not verified |

## Full trace

1. **Public tools** - acquisition through disposal.
2. **Schema** - action-specific.
3. **Handler** - see stages 1-11.
4. **Engine mutation** - persisted machine, field soil, water, ledger.
5. **Scheduler/Night** - wear, service, cold exposure, lay-up, burst.
6. **Observation** - status, alerts.
7. **Ledger/NAV** - purchase, diesel, electricity, maintenance, repair, lay-up, resale.
8. **Invariants** - all asset and field bounds.

## Source-verified specifics and gaps

- Durability is structurally sound: hours, condition, service clock, uniformity and winterisation stamps are ordinary persisted state.
- Guard paths (saturated, freeze, empty buffer, breakdown, missed deadline) all fail non-destructively.
- **Economic viability is not established.** No 365-day seed was run. The 28-day lead with no used/lease path is a real capital-timing constraint, and the prompt correctly forbids inferring profitability from the reference run.
