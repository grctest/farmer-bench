# Stage 8: Profit, invariants and repeatability

## Claim under audit

Reconcile a seeded year of processor interactions through price changes and reputation movement, then repeat to show state persistence; report technical support and economics separately.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `runTick` / invariants | source-verified | `runTick()` advances the clock, runs systems in `CANONICAL_SYSTEM_ORDER` (clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation) and calls `assertStateInvariants()` (`tick.ts:64-96`). `assertStateInvariants` imports and calls `assertReputation` from `invariants-community.ts` (`invariants.ts:43-48,155-158`). |
| `scoreFarmRun` credits landlord standing only (`scoring.ts:424-429`); `reputation.ts:3-8` states reputation is not valued into NAV. | source-verified | Processor standing persists but has a direct economic effect only through price/risk readers. |
| `CHANGELOG.md:5` records `supplier/processor/regulator standing consequences` as implemented in the published artifact. | committed-artifact | Dated evidence only, not proof of today's runtime. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Repeat | same tool set both seasons | registry immutable | `adjustReputation` writes a new state object; `runTick` validates invariants each tick | all 16 systems run each tick | score survives tick/phase/year boundary via `state.reputation` | observation refreshes each tick | no processor NAV bucket | `tick.ts#runTick`, `invariants.ts#assertStateInvariants` | source-verified |

## Verdict

**Technical support: partially functional.** Persistence and invariant coverage are source-verified. **Economics: not verifiable** — no fixed-seed 365-day dispatcher probe was run, and one seed or a reference baseline cannot establish processor-specific profitability.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: lower processor standing, run a year boundary, confirm band/multiplier persist. Negative: assert a score outside 0..100 after a tick; `assertReputation` must fail the run.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
