# Verification — paid weather service

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified: full fidelity chain present; work-decision bridge absent |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed comparison of 2,000¢ fee against an avoided weather loss; free alternatives exist |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one paid source row; three sources distinct; schema admits weather topics |
| Reachable | Pass | cash gate only for positive fee; free alternatives remain reachable |
| Executed | Pass | fee posted once via ledger; seeded forecast produced |
| Effective | Fail | forecast never gates a work order (ADV-01) |
| Observable + recoverable | Pass | forecast/index/alert returned; specific rejection codes |
| Settled + durable | Pass | fee posts balanced; cash from ledger |
| Repeatable + economical | Not verifiable | no avoided-loss comparison; fee not a subscription (ADV-02) |

## Symbols opened and callers searched

Opened: `info-network.ts:53-134,315-384`, `info-advice.ts` (all), `info-subscriptions.ts` (all), `market-advice.ts:37-60,287-455`, `weather.ts` forecast helpers, `work-windows.ts#workWindowGate`, `finance-system.ts:146`, `sell-spot`. Callers searched: `weatherAdviceGround`, `publishedForecast`, `workWindowGate`, `advisedLagDays`, `adviceSubscriptionMultiplier`, `sensorMultiplier`.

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
