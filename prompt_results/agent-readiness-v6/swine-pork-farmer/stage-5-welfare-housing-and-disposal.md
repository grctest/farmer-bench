# Stage 5 — Welfare, housing and disposal

Stage verdict: **Fully functional by source**.

## Scope

`get_welfare_report`, housing/pasture tools, `manage_predication` where applicable, confinement/range heat and stocking, mortality, disposal.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_welfare_report`, housing/pasture tools, `manage_predication` where applicable, confinement/range heat and stocking, mortality, disposal. | source-verified |
| Reachable | `get_welfare_report` (animal-care.ts:753), `manage_predation` (predation.ts:27), housing tools (housing.ts). | source-verified |
| Executed | Registered once; welfare and predation reads are phase '*'; herd mutations gated on livestock domain. | source-verified |
| Effective | `welfareBand`, `overstockingConditionPenalty`, `disposalCompoundCharge`, `arrivalStandstill` reach live welfare/mortality math. | source-verified |
| Observable/recoverable | `get_welfare_report` and care-due observations disclose crowding, heat and disposal duty. | source-verified |
| Settled/durable | Disposal and mortality charges post once and write down herd value. | source-verified |
| Repeatable/economical | House hogs inside capacity with clean water; assert welfare band and no compounding charge. / Overstock confinement or leave a dead hog undisposed; assert condition/mortality penalty and a single compounding charge. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_welfare_report`, housing/pasture tools, `manage_predication` where applicable, confinement/range heat and stocking, mortality, disposal.
- **Registration and availability predicate:** `get_welfare_report` (animal-care.ts:753), `manage_predation` (predation.ts:27), housing tools (housing.ts).
- **Handler:** Registered once; welfare and predation reads are phase '*'; herd mutations gated on livestock domain.
- **Engine mutation:** `welfareBand`, `overstockingConditionPenalty`, `disposalCompoundCharge`, `arrivalStandstill` reach live welfare/mortality math.
- **Scheduler / Night caller:** Night composer advances herd disease, predation and disposal compounding.
- **Persisted state and invariants:** Welfare inputs persist on herd state; `assertLivestock` bounds records.
- **Observation / alert:** `get_welfare_report` and care-due observations disclose crowding, heat and disposal duty.
- **Ledger / NAV / settlement:** Disposal and mortality charges post once and write down herd value.

Exact source symbols: src/farmbench/engine/livestock-welfare.ts#welfareBand; src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty; src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge; src/farmbench/engine/labor-system.ts#runNightDomainPasses.

## Positive path

House hogs inside capacity with clean water; assert welfare band and no compounding charge.

## Negative / guard path

Overstock confinement or leave a dead hog undisposed; assert condition/mortality penalty and a single compounding charge.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
