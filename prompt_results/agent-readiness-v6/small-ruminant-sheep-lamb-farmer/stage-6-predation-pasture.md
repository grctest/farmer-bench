# Stage 6 — Predation/pasture

`manage_predation` register/install/risk/hygiene/dispose/status, guardian-dog controls, `manage_pasture`, rotation checks, stocking density and mortality uplift are live into herd state. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | predation, pasture and forage tool entries |
| Reachable | Pass | paddocks, controls/permits, guardian dogs |
| Executed | Pass | `checkRotation`/`grazePaddock` and predation handlers mutate state |
| Effective | Pass | rest/residual recovery, stocking mortality, disposal duties, welfare effects live |
| Observable | Pass | `manage_predation status`, `manage_pasture status`, alerts |
| Settled/durable | Pass | paddock residual/rest and predation records persisted |
| Repeatable | Pass | permits decay; unique records; bounded effects |

## Complete trace

- **Public tool / schema:** `manage_predation action=register|install|risk|hygiene|dispose|status`, `manage_pasture`, `manage_forage budget|status`.
- **Registration / predicate:** predation/pasture registry entries → `TOOL_REGISTRY`.
- **Handler:** `engine/grazing.ts#checkRotation/#grazePaddock`; `engine/predation.ts#advancePredationNight`; `tools/registry/predation.ts`.
- **Engine mutation:** `PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM` gate grazing; `housing-grazing.ts#stockingDensityAuHa/#overstockingMortalityUplift` price density; `care.ts#recordCareTask` bedding/clean on disposal.
- **Scheduler / Night:** `advancePredationNight` and livestock Night pass consume controls/decay.
- **Persisted state / invariants:** paddock, predation records, mortality; `assertPredationState`.
- **Observation / alert:** predator risk and enabling tools disclosed.
- **Ledger / NAV:** herd value and mortality affect NAV via calibrated baselines.
- **Source symbols:** `engine/grazing.ts#checkRotation/#grazePaddock/#PADDOCK_REST_DAYS_REQUIRED/#RESIDUAL_MIN_CM`; `engine/housing-grazing.ts#stockingDensityAuHa/#overstockingMortalityUplift`; `engine/predation.ts#advancePredationNight`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
