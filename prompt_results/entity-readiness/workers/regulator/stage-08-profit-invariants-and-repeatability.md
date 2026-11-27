# Stage 8: Profit, invariants and repeatability

## Claim under audit

Reconcile a seeded year of regulator interactions through price changes and repeat across a year boundary; report technical support and economics separately.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `runTick` / invariants | source-verified | `runTick()` advances the clock, runs systems in `CANONICAL_SYSTEM_ORDER` (clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation) and calls `assertStateInvariants()` (`tick.ts:64-96`). `assertStateInvariants` imports and calls `assertReputation` from `invariants-community.ts` (`invariants.ts:43-48,155-158`). |
| `scoreFarmRun` has no regulator NAV bucket; regulator's economic effect is entirely through buyer multipliers (`buyer-standing.ts:100-116`). | source-verified | Persistence is state-level, not NAV-level. |
| `CHANGELOG.md:5` lists regulator standing consequences as implemented (committed artifact). | committed-artifact | Dated evidence only. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Repeat | same tool set both seasons | registry immutable | `recordViolationReputation` writes new state; `runTick` validates invariants | full 16-system tick | regulator score and marks survive tick/year boundary | observation refreshed | no direct NAV bucket | `tick.ts#runTick`, `reputation.ts#recordViolationReputation` | source-verified |

## Verdict

**Technical support: functional.** Write→read, invariant and persistence chains are source-verified. **Economics: not verifiable** — no fixed-seed 365-day probe was run; the 25% attenuation means entity-level profitability is not established by a generic baseline.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: lower regulator score, cross a year boundary, observe a lower buyer multiplier. Negative: an out-of-range score fails `assertReputation`.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
