# Stage 7 - Outcome and repeatability

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Check | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Plan variance | Pass | plan vs ledger | `farmPlanVariance` compares the latest plan with the year's ledger report, 30-day obligations and balance-sheet equity; a pivot that posts nothing shows no revenue | `src/farmbench/engine/farm-plan.ts:172-201` | source-verified |
| Latest-plan selection | Pass | superseded plans filtered, highest revision wins | `latestFarmPlan` | `farm-plan.ts:204-224` | source-verified |
| Mixed-domain invariants | Pass | `assertStateInvariants` and `assertDomainCapabilities` run on Night-close ticks (and always when configured) | `facade.ts#endPhase:330-340` | `src/farmbench/engine/facade.ts:330-340` | source-verified |
| Cash / NAV | Pass | sale, lease, wage and clawback postings each settle once; NAV across opening/terminal uses one scoring function | `assessNavAcrossStates` | `src/farmbench/engine/state/nav.ts:54-68`; `scoring.ts#scoreFarmRun` | source-verified |
| Second pivot | Pass (mechanically) | the tool set and system set are state-independent, so a second pivot in the same run sees the same handlers; farm plan can be amended once per year | `activeDomains`, `recordFarmPlan amend` | `active-domains.ts:11-35`; `farm-plan.ts:112-118` | source-verified |
| Exit cleanliness | Partial | livestock retirement discards links without settlement (F15-02) | `diversification.ts:668-682` | see stage 5 | source-verified |
| Terminal run | Not verified | no fixed-seed 365-day run to terminal state | - | - | runtime not re-probed |
| Profitability | Not established | switch costs, rents, wages and retained enterprise costs under one seed are unproven | - | - | not executed |

## Assessment

Technical support is **Partially functional**: pivots are reachable, additive
and simulated inside a fixed canonical system set; carry-over/resume and most
exits are properly settled; the livestock retirement remains a destructive,
unsettled exit (F15-02) and two plumbing gaps are Low (AS-01, AS-02).

Economic viability is **not established**. A successful pivot is a state
change, not a profit: this audit did not execute a season, and a changed plan
record plus new domain state is not evidence of a positive year after switch
costs.
