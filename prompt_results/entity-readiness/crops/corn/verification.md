# Verification — corn (field)

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified: full crop loop present except catalog storage-flag propagation |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed corn A/B run; provenance confidence low; storage-flag gap unpriced |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct catalog rows and variety/SKU registrations; one tool entry per action |
| Reachable | Pass | standard phase/capacity/cash gates; no hidden corn predicate |
| Executed | Pass | work orders bind machine/operator and mutate crop/soil state |
| Effective | Partial | yield, grade and sale are live; storage-sensitive flag does not propagate (CR-01) |
| Observable + recoverable | Pass | get_field_status publishes stage, stress and next tool |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no fixed-seed A/B run; provenance confidence low (CR-08) |

## Symbols opened and callers searched

Opened: `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, four crop JSONs, `varieties.ts`, `specialty-contracts.ts`, `phenology.ts`, `timing-curves.ts`, `yield.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `harvest.ts`, `harvest-moisture.ts`, `machinery.ts`, `crop-quality.ts`, `grade-discounts.ts`, `market-sale-paths.ts`, `elevator.ts`, `drying.ts`, `storage-logistics.ts`, `market-system.ts`, `tick.ts`, `scoring.ts`, `invariants-extra.ts`, `observability.ts`.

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
