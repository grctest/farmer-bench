# Verification — corn early hybrid

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified: identity/GDD/ceiling/traits present; slope, insurance and maturity labelling drift |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed frost-escape comparison against full-season corn; −4% premium and 96%/55% traits not A/B measured |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct catalog row and SKU; aliases limited to weight/Ky/grain handling |
| Reachable | Pass | same work-order and phase gates as corn |
| Executed | Pass | stand, harvest and settlement mutate persisted state |
| Effective | Partial | GDD/ceiling/traits live; planting slope, insurance label and maturity delta drift |
| Observable + recoverable | Pass | stage, stress and frost-pocket data published |
| Settled + durable | Pass | graded lot and receivable survive ticks |
| Repeatable + economical | Not verifiable | no fixed-seed frost-escape A/B comparison |

## Symbols opened and callers searched

Opened: the same symbol set as corn plus `calibrated-finance.ts:128-210` (provisional RMA alias), `yield.ts:50-58,215-237`, `nutrient-demand.ts:47,160,303`, `crop-completion.ts:374,425,1590,2047`, `postharvest.ts:167`, `elevator.ts:450`, `harvest-moisture.ts:245`, `specialty-contracts.ts:556-564`.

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
