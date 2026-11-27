# Verification — extension bulletin

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified: profile, cost, lag, band and persistence all present |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B comparison of owner-hours against decision value |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one row in PUBLISHED_ADVICE_SOURCES; schema admits source/topic/signalRef |
| Reachable | Pass | zero-cost read passes cash gate even at negative cash |
| Executed | Pass | owner-hours charged, request deduped, signal delivered at Night |
| Effective | Partial | price signal can move spot; non-price topics advisory-only |
| Observable + recoverable | Pass | read/pending/signal published; six specific rejection codes |
| Settled + durable | Pass | no cash entry for zero-fee reads; owner-hours persisted |
| Repeatable + economical | Not verifiable | no fixed-seed owner-hour value comparison (ADV-04) |

## Symbols opened and callers searched

Opened: `info-network.ts:53-145,276-384`, `info-advice.ts` (all), `market-advice.ts` (all), `info-subscriptions.ts:183-280`, `info-state.ts`, `tick.ts`, `finance-system.ts:146`, `sell-spot`. Callers searched: `adviceRequestKey`, `chargeAdviceHours`, `advisedLagDays`, `adviceObservation`, `staleRead`.

## What was NOT verified

- No `bun test`, no full check chain, no lint/typecheck run.
- No fixed-seed public-dispatcher probe (not authorized); runtime is **not re-probed**. No tool-call success is claimed.
- No live model provider or `farmbench run` invocation.
- No source, test, catalog, config, `lat.md/`, or sibling output folder was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, multiplier chains, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon and standard ruleset | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
