# Verification — soybean

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified: identity, biology, pollination, credit and settlement present; storage flag does not propagate |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B run comparing 70 bu/ac at 1,150¢/bu with the legume-credit rotation benefit |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct catalog row and two specialty SKUs |
| Reachable | Pass | standard work-order and cash gates |
| Executed | Pass | planting, pollination, harvest and settlement mutate state |
| Effective | Partial | credit/+2%/pollination/shatter live; storage flag not propagated (CR-01) |
| Observable + recoverable | Pass | flowering pollination and stress published |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no fixed-seed rotation-value comparison |

## Symbols opened and callers searched

Opened: the shared crop symbol set plus `nutrient-recommendations.ts:174-260,485,616`, `agronomy.ts:890-914`, `crop-quality.ts:606-616,1357-1408`, `harvest-moisture.ts`, `specialty-contracts.ts:665-687,713-731`.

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
