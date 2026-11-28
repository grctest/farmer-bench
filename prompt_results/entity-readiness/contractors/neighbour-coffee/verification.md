# Verification — neighbour coffee

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | one `get_advice` entry; free row distinct from paid sources |
| Reachable | Pass | 0¢ passes cash gate; only 16-hour owner cap applies |
| Executed | Pass | dedupe, fidelity chain, ledger no-op, Night delivery via finance-system.ts:146 |
| Effective | Partial | only `price` topic moves a capped spot quote (NC-01) |
| Observable + recoverable | Pass | reads/signals/stale alerts published; five enumerated rejections specific |
| Settled + durable | Pass | no cash charge; owner-hours and reads bounded and durable |
| Repeatable + economical | Not verifiable | mechanical repeat; no fixed-seed value comparison (NC-03) |

## Symbols opened and callers searched

Opened: info-network.ts (542), info-advice.ts (632), market-advice.ts (486), info-subscriptions.ts (280), info-state.ts, finance-system.ts, tick.ts, tool-codes.ts, observe/observe-views/observe-alerts, invariants-extra.ts

Callers searched: adviceSource, adviceObservation, adviceQualityMultiplier, chargeAdviceHours, advisedLagDays, advanceAdviceNight, adviceSalePriceMultiplier, recordAdviceRead

## Now-fixed items

- Earlier claims of no idempotency, no Night delivery and no persisted signal are **fixed**: `adviceRequestKeys`, `advanceAdviceNight` via `finance-system.ts:146`, `deliveredSignals`.
- Zero-cost reads are no longer blocked by negative cash (`info-advice.ts:377-386`) — fixed.
- The published band can no longer reveal hidden truth: it is derived from published parameters and floored at 0.15 (`info-network.ts:276,335-344`).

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
