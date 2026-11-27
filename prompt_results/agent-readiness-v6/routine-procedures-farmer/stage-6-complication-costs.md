# Stage 6 — Complication costs

## Stage verdict: Partially functional

Complications create a treatment, withdrawal, follow-up day, extra posted cash and health loss, but the follow-up deadline is not alerted or sold as a recovery path.

## Scope

Trace treatment records, follow-up deadlines, withdrawal, health/condition loss, extra cash postings and recovery paths.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock` procedure actions `*`; `treat` action for recovery | source-verified |
| Provider schema/fallback/aliases | action and herd/operator aliases | source-verified |
| Dispatcher validation | standard | source-verified |
| Handler | complication result drives a second ledger posting and `ignoredArgs` disclosure (registry-livestock-husbandry.ts:1340-1354) | source-verified |
| Engine | `complicationCostCents = round(cost*0.5)`, `withdrawalTicks = 14*4`, `recordTreatment`, record fields `followUpDueDay`/`withdrawalTicks`/`complicationCostCents`, `healthPct -= 5` (routine-husbandry.ts:210-281); `COMPLICATION_WITHDRAWAL_DAYS=14` (136) | source-verified |
| Night caller | withdrawal ticks consumed by `advanceHerdForTick`/sale gates | source-verified |
| Persisted state/invariants | bounded records and treatment ids under `assertLivestock` | source-verified |
| Observation | no `followUpDueDay` alert | source-verified |
| Ledger/NAV/scoring | both postings debit `veterinary`, credit `cash`; cash derived from ledger | source-verified |

## Positive path

A complication is priced, recorded and treated; the operator can call `treat` to close the follow-up and wait out withdrawal before sale.

## Negative/guard path

A complicated procedure leaves `healthPct` lower and a 56-tick withdrawal on the product; the due day is not surfaced to the agent.

## Findings

- **RP-03 (Medium):** add `routineProcedureAlerts` reading `followUpDueDay` to `src/farmbench/engine/routine-husbandry.ts` and spread into `buildObservation`, naming `manage_livestock action=treat` as the enabling path.

Source label: source-verified throughout. No runtime probe was run.
