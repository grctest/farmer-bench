# Stage 12 — Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day year reconcile through purchase/lease, fuel, maintenance, repair, lay-up and sale/auction, do hours/condition/service persist into a second season, do guard paths fail safely, and do `assertStateInvariants` and `scoreFarmRun` include the asset and its costs?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | All settlement tools exist |
| Reachable | Pass | source-verified | Paths are agent-driven |
| Executed | Pass | source-verified | Handlers and Night systems are wired |
| Effective | Pass | source-verified | Ledger/NAV consume persisted state |
| Observable & recoverable | Pass | source-verified | Status/notices disclose |
| Settled & durable | Pass | source-verified | Invariants and scoring include machinery |
| Repeatable & economical | Partial / not established | source-verified + arithmetic | Second-season persistence is source-verified; profitability is not |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Scoring includes machinery NAV | `src/farmbench/engine/scoring.ts:574-577`; weights `:800, :828` | source-verified | Asset counted |
| Invariants validate machinery value fields | `src/farmbench/engine/state/invariants.ts:1449-1456` | source-verified | Non-negative basis |
| Invariants run on post-invoke state | `src/farmbench/runner/dispatcher.ts` (per prompt note; `applyEffects` also calls them at `src/farmbench/engine/effects.ts:115`) | source-verified | Confirmed for effects |
| Hours/condition/service persist | machine state fields; `lastServiceEngineHours` | source-verified | Persisted in run state |
| Lease payments settle | `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | Recurring |
| Fuel cost | `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` (`:1243-1273`) | source-verified | Integer cents |
| Maintenance cost | `machinery.ts#machineMaintenanceCostCents` (`:267-273`) | source-verified | 2% + 12,000¢ |
| Sale proceeds | `machinery.ts:1493-1555` | source-verified | Net of fees |
| Cold-exposure cap | none | source-verified (absence) | See UT-01 |

## Fixed-seed arithmetic (source-derived, not a run)

For a new utility tractor at 2,800,000¢:

- Fuel at the fallback quote: 7 L/h × (120 + 15)¢/L = 945¢/h before bulk discount; at a 1,000 L order the 5% tier lowers the delivered rate.
- Routine service every 100 h: 2% × 2,800,000 + 12,000 = 68,000¢ per service.
- Immediate liquidation: 2,800,000 × 0.75 = 2,100,000¢ gross, minus 3% and 15,000¢ transport ≈ 2,022,000¢ net.

These are arithmetic facts, not a profitability result. A 365-day run was not executed.

## Full trace

- Public tools: buy/lease, refuel, configure, calibrate, schedule/repair, lay-up, sell/auction.
- Engine: machinery system Night pass, finance obligations, scoring.
- Observation: status and notices.
- Ledger / NAV: one posting per event; scoring sums machinery NAV.
- Invariants: asset basis and cash equality.

## Source-verified specifics and gaps

- **Technical support:** the accounting and persistence loop is complete in source.
- **Economic viability:** not established. The entity carries a 25% immediate resale haircut, a 7 L/h fuel cost, 68,000¢ services per 100 h and a possible unrequested 8,500¢ lay-up charge; whether any season is profitable depends on work revenue that this entity audit does not model.
- **UT-01** (cold-exposure cap) and **UT-02** (automatic lay-up spend) are the material repeatability risks across seasons.
- No runtime probe was performed.
