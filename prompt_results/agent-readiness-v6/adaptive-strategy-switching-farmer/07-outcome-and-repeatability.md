# Stage 7 — Outcome and repeatability

**Header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, runtime not re-probed.

**Stage verdict: Partially functional; economics not established.** Scoring
consumes the pivoted domains correctly and both NAV bases are always carried,
but a run that took some exit pivots cannot reach day 365 cleanly because the
invariant hub rejects its state first. The committed reference evidence is
unprofitable on every published seed, so this persona's profitability is an open
question, not a demonstrated result.

## Evidence matrix

| Gate | Public tool / action | Schema & registration | Handler (source symbol) | Engine mutation / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Settled | terminal scoring | `scoreFarmRun` (`engine/scoring.ts`) via `assessNavAcrossStates` (`engine/state/nav.ts`) | Folds the same NAV components twice (holding and forced) | Called at attempt close; bankruptcy forces the forced basis | `NavBreakdown` sums reconcile (`reconcileNavBreakdown`); safe-integer total asserted | Score card carries both bases | Includes land, machinery, structures, livestock, apiary, inventory, leases and obligations | source-verified | Functional |
| Settled | payment/settlement on the forced basis | `terminalSettlementPayout`, `terminalSettlementPosting` (`season/attempt.ts`) | Posts only on the forced-liquidation basis | Night/attempt close | Balanced ledger entries; holding attempts post nothing | Manifest carries the settlement | Liquidation haircuts per `FORCED_LIQUIDATION_HAIRCUTS` | source-verified | Functional |
| Effective | plan variance after a pivot | `get_farm_plan_variance` | `farmPlanVariance` | None | Reads the plan year and the ledger | Unknown `planId` silently returns the latest plan (AS-09) | Equity and obligations | source-verified | **Partial (AS-09)** |
| Effective | plan after amendment | `record_farm_plan amend:true` | `recordFarmPlan` | Appends a revision with `supersedes` | `assertFarmPlanState` enforces monotonic revision and one current per year | `farmplan:amended` note | None | source-verified | Functional |
| Settled / durable | mixed-domain state after adds | `assertStateInvariants` at Night close and persisted reads | Invariant hub | Runs after every validated tick | Livestock, apiary, land enterprise, farm plan, lease, worker and work-order validators all run | Failure attributes to one subsystem | NAV read follows the same state | source-verified | Functional for add-only pivots |
| Settled / durable | mixed-domain state after exits | Same hub | Same | Same | **AS-01** (apiary contracts), **AS-04** (sell land), **AS-05** (fire worker) throw at the next Night close | The agent sees a `HARNESS_ERROR` envelope, not a domain reason | Run cannot reach terminal scoring | source-verified | **Not functional** |
| Repeatable | second add pivot | `manage_bees establish`, `buy_livestock`, `create_lease`, `hire_worker`, `buy_machine` | Same handlers | Each appends independent records | Ids monotonic; caps enforced | Domains and capacity grow | Each obligation posts | source-verified | Functional |
| Repeatable | second exit pivot | `retire_enterprise`, `sell_land`, `fire_worker`, `terminate_lease` | Same handlers | Same | Same invariant breaks repeat deterministically | No recovery hint | No settlement | source-verified | **Not functional** |
| Terminal | fixed-seed 365-day run | Season attempt | `executeAttempt` → `endPhase` × 1,460 | Night cadence validation | Any invariant failure becomes a non-rankable harness error | Attempt manifest records it | Score excludes it | source-verified | **Not verifiable without a run** |
| Economic | persona profitability | — | `scoreFarmRun` | — | — | — | Committed reference: seed 1 `profitCents` −23,045,970, opening NAV 35,110,638, 0 harvested crop lots; all three seeds unprofitable | committed-artifact | **Not established** |

## Trace

1. **Scoring is pivot-aware.** `computeNav` sums every domain bucket it finds:
   land, machinery, structures, livestock, apiary, inventory, receivables, plus
   signed environmental-quality adjustments and liabilities, and applies lease
   rent as a memo line already inside obligations. Adding an enterprise therefore
   moves NAV once; removing one removes its bucket. The forced basis applies the
   published haircuts and is used when the outcome is bankrupt or when a terminal
   settlement is posted.
2. **Plan variance is not an outcome authority.** It reports ledger revenue and
   expenses against the filed plan, plus obligations and equity. It never
   changes cash or score. Its one defect is substituting the latest plan for an
   unknown id.
3. **Mixed-domain invariants are the real terminal gate.** The hub runs
   livestock, apiary contracts, land enterprises, farm plans, work orders,
   workers and leases at every Night close. Add-only pivots stay valid. Exit
   pivots can produce invalid states (AS-01, AS-04, AS-05) that surface as a
   harness error instead of a farm reason, so the attempt cannot be scored.
4. **A second pivot is where the persona's premise breaks.** Switching again
   after an exit means re-entering a domain whose records may be stranded or
   whose land is locked (AS-03, AS-06), and the invariant failure repeats
   deterministically.
5. **Economics.** No run was executed. The committed scripted-year artifact
   records the only 365-day economic evidence in the tree: all three seeds are
   unprofitable, with zero harvested crop lots, on a ruleset with the same
   single realism mode. That does not prove this persona loses money, but it
   removes any default assumption that seed 1 is profitable. A fixed-seed
   dispatcher probe with an explicit operator authorization is required to
   settle it.

## Stage findings

- **AS-01, AS-04, AS-05** prevent a clean terminal state after the corresponding
  exits.
- **AS-09** misreports variance after a plan reference mistake.
- Economic viability remains unproven (no finding id: it is an evidence gap).
