# Stage 4 — Feeding and health

## Intent

`lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/livestock-systems.md#Disease and health`, `lat.md/livestock-systems.md#Preventive herd health`, `lat.md/livestock-systems.md#Herd-work days`, and `prompts/02-cow-farmer.md` §3.4 require real feed/water/ration, reserve, health, vaccination, withdrawal, diagnostic, routine-procedure and herd-work behavior.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `manage_livestock feed/water` | Yes | Yes | Yes | Yes; lot consumption and reserve mutation are real |
| `mix_tmr` | Yes | Yes | Partial | Yes; duplicate lot/role validation is broken |
| Ration phase/completeness | Inside `manage_livestock` | Yes | Partial | Components are caller-asserted, not quantity-backed |
| `schedule_health_programme` | Yes | Yes | Yes | Yes; task scheduling works |
| `run_herd_diagnostic` | Yes | Yes | Partial | Caller can assert skill; diagnostic result is random |
| `manage_herd_work` | Yes | Yes | Partial | Sessions mutate state; hours are not consumed |
| Routine procedures | `manage_livestock` actions | Yes | Yes | Yes; state-derived skill and complication/withdrawal work |
| Vaccination/withdrawal | Multiple tools | Yes | Yes | Vaccine efficacy now reaches coverage; sale gates enforce withdrawal |
| `manage_water_ops heater` | Yes | Yes | Yes | Yes; required for winter stock water |
| Disease/reportable actions | `manage_livestock` | Yes | Yes/partial | Standstill/depopulation work; vet can clear disease directly |

## What works

- Feeding consumes a real kg lot, records feed value/quality, ration identity, phase, bunk space and hazards (`src/farmbench/tools/livestock/registry-livestock.ts:289`). Water fills reserves and can record sizing/quality (`src/farmbench/tools/livestock/registry-livestock.ts:898`).
- Winter stored-forage top-up uses integer quantities and does not recreate the old fractional-lot invariant crash (`src/farmbench/engine/livestock-nutrition.ts:763`).
- Live starvation/thirst mortality is no longer a stub: `settleMortality` combines `dailyMortality`, thermal, disease, deficiency, neonatal, grazing and condition terms (`src/farmbench/engine/livestock-tick-helpers.ts:359`).
- Vaccine fridge excursions now reduce efficacy consumed by preventive vaccination and disease coverage (`src/farmbench/engine/herd-health-programme.ts:191`; `src/farmbench/engine/animal-care.ts:286`; `src/farmbench/engine/livestock-disease.ts:173`). The v3/v4 “cosmetic fridge” finding is fixed.
- Routine procedures post costs, roll complications, and create withdrawal records (`src/farmbench/engine/routine-husbandry.ts:164`).
- `manage_water_ops action=heater` installs a real paid trough heater and prevents freeze loss (`src/farmbench/tools/registry/water-operations.ts:73`).

## Broken or missing now

1. **H8 — `husbandry_task feed/water` creates reserves for free.** The tool calls `creditCareReserves`, which adds a full day of feed/water and book value without consuming inventory or posting cost (`src/farmbench/tools/registry/animal-care.ts:274`; `src/farmbench/engine/care.ts:374`). A cattle-only agent can avoid buying feed entirely while keeping `care` current.
2. **H8 — ration completeness is caller-asserted.** `feedLivestock` consumes one lot, then accepts a `components` string list; it validates that component IDs are known feeds but not that those components exist in inventory or were actually fed (`src/farmbench/tools/livestock/registry-livestock.ts:340`). Passing `['cattle-grain','hay']` while feeding only hay marks a feedlot ration complete.
3. **H8 — `mix_tmr` can overdraw a duplicated lot.** Per-component checks happen before duplicate quantities are aggregated (`src/farmbench/tools/registry/inputs.ts:463`, `src/farmbench/tools/registry/inputs.ts:517`).
4. **M1 — `run_herd_diagnostic` trusts caller `operatorSkill`.** The tool reads it directly from arguments (`src/farmbench/tools/registry/herd-health.ts:67`) and the engine only compares the number (`src/farmbench/engine/herd-health-programme.ts:150`). No worker/owner record is consulted.
5. **M1 — diagnostics are not linked to hidden or visible health state.** The result is a uniform 0..1 draw (`src/farmbench/engine/herd-health-programme.ts:159`), independent of disease, SCC, lameness or parasites. It is paid state mutation, but not a meaningful diagnosis.
6. **M8 — herd-work capacity is checked but never spent.** `herdWorkCompletionGate` compares required hours with current phase capacity (`src/farmbench/engine/herd-work.ts:126`), but completion does not decrement capacity, fatigue or a work ticket. Multiple sessions can complete in one phase.
7. **M8 — drench withdrawal/product rules are incomplete.** `runDrenchDecision` accepts any non-empty product, does not consume inventory, and hardcodes 56 withdrawal ticks (`src/farmbench/engine/herd-work.ts:331`, `src/farmbench/engine/herd-work.ts:367`) instead of using `TREATMENT_PRODUCT_RULES`.
8. **M2 — health task due dates clamp at day 365.** `scheduleHealthProgramme` uses `Math.min(365, day + interval)` (`src/farmbench/engine/herd-health-programme.ts:107`), making year-end schedules prematurely due.
9. **M7 — cold/wet discipline losses remain invisible to care/disposal.** See H3 in Stage 3; feeding and bedding can prevent the loss, but the agent's death/disposal view does not report it.

## Exact fixes

- Remove free reserve credit from `husbandry_task feed/water`, or make it consume the same catalog-priced inventory lots as `manage_livestock feed/water`. A care ledger entry alone must not create physical feed/water.
- Track actual component quantities from distinct inventory lots; compute ration completeness only from consumed product IDs and amounts.
- Aggregate duplicate `mix_tmr` lot withdrawals before validation and enforce grain/protein/mineral roles.
- Resolve diagnostic operator skill from `operatorId`/owner state; derive diagnostic outcomes from the relevant herd condition with bounded noise.
- Convert herd-work completion into a capacity-consuming ticket or decrement a per-phase work budget; consume drench inventory and use product-specific withdrawal rules.
- Normalize health-task dates across year boundaries.

## Verdict

**Partial.** Core feeding, watering, mortality, vaccination, withdrawal and routine procedures are real. The presence of free reserve creation, imaginary ration components, caller-trusted skill and non-consuming work capacity means the operational/economical loop is not trustworthy.
