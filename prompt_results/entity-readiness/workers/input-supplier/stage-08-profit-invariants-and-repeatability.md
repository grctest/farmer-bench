# Stage 8: Profit, invariants and repeatability

## Claim under audit

Reconcile a seeded year of supplier purchases through price/availability changes and repeat to prove standing persistence; report technical and economic results separately.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `runTick` / invariants | source-verified | `runTick()` advances the clock, runs systems in `CANONICAL_SYSTEM_ORDER` (clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation) and calls `assertStateInvariants()` (`tick.ts:64-96`). `assertStateInvariants` imports and calls `assertReputation` from `invariants-community.ts` (`invariants.ts:43-48,155-158`). |
| `scoring.ts` has no input-supplier NAV bucket; standing affects purchase cost and fill, not asset valuation. | source-verified | Persistence is state-level. |
| `CHANGELOG.md:5` records supplier standing consequences (committed artifact). | committed-artifact | Dated evidence only. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Repeat | same purchase tool both seasons | registry immutable | `recordInputSupplierStanding` writes new state; `runTick` asserts invariants | full 16-system tick | score and markers survive tick/year boundary | observation refreshed | purchase cost reaches ledger and net margin | `tick.ts#runTick`, `input-market.ts#placeInputOrder` | source-verified |

## Verdict

**Technical support: functional.** **Economics: not verifiable** — no fixed-seed 365-day purchase probe was run; one seed cannot establish supplier-specific profitability.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: dock supplier score, cross year boundary, observe persistent higher quote. Negative: score out of range fails `assertReputation`.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
