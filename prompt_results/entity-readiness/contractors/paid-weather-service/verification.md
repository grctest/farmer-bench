# Verification — paid weather service

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one `get_advice` entry; three source rows distinct; schema admits all weather topics |
| Reachable | Pass | no hidden predicate; cash/hour/topic guards in handler |
| Executed | Pass | dedupe, fidelity chain, ledger posting, Night delivery via finance-system.ts:146 |
| Effective | Partial | forecast/alert produced but no work gate consumes it (PW-01/PW-02) |
| Observable + recoverable | Pass | topicData + forecast published; six registered rejection codes |
| Settled + durable | Pass | balanced posting, waiver state-derived, bounded advice state |
| Repeatable + economical | Not verifiable | repeatable mechanics; no avoided-loss A/B probe (PW-03) |

## Symbols opened and callers searched

Opened: info-network.ts, info-advice.ts (632), info-subscriptions.ts (280), info-sensors.ts, weather.ts#forecastWeatherWithConfidence/tightenForecastInterval, work-windows.ts#workWindowGate, market-advice.ts, finance-system.ts, tick.ts, tool-codes.ts, observe-views.ts, invariants-extra.ts

Callers searched: get_advice, weatherAdviceGround, publishedForecast, advanceAdviceNight, adviceSubscriptionMultiplier, advisedVisitCostCents, workWindowGate callers, frostHarvestGate

## Now-fixed items

- No idempotency / no Night delivery / no persisted signal — fixed.
- Uncovered subscriptions wrongly granted `advisory` fidelity — fixed (info-subscriptions.ts:251-257).
- Zero-cost reads blocked by negative cash — fixed (info-advice.ts:377).

## What was NOT verified

No fixed-seed dispatcher probe (not authorized); runtime is **not re-probed** and no tool-call success is claimed. No `bun test`, full check chain, or live model provider was run. No source, test, catalog, config, `lat.md/`, prompt, golden/reference artifact, or folder outside the eight assigned was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon, standard ruleset and seed results | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
