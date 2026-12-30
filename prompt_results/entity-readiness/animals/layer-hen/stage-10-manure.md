# Stage 10 — Byproducts and manure

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Manure accrual | — | tick | `manureKg += head * (daily_manure_kg_per_head / 4)` → 0.025 kg/head/day | `advanceHerdForTick` (each phase) | `herd.manureKg` | observation `manureKg` | — | `livestock-tick.ts#advanceHerdForTick` (`manureKgPerHead`) | source-verified |
| Handling wage | — | Night | once-keyed `MANURE_HANDLING_CENTS_PER_HEAD_DAY × head` debit `labor` / credit `cash` | `advanceHerdForTick` night | ledger key `MANURE-HANDLING:<id>:<y>-<d>` | notice | ledger, cash | `livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`; `livestock-tick.ts` | source-verified |
| Removal to spread | `manage_livestock action=manure` | `manureProfileIdForSpecies('layer')` non-null | removes `removedKg`; winter ban/frozen/snow `PRECONDITION_FAILED`; cost `contractor_expense`/`cash` | — | `herd.manureKg` reduced | result `removedKg`, `remainingManureKg` | ledger + cash | `registry-livestock.ts` (manure handler ~3180) | source-verified |
| Apply to land | `apply_manure` | domain `field_work`, phase `*` | updates field N/P/K and records application; 200/50/800 ft setbacks (`water_class`/`incorporated_within_24h_same_date`/`permanent_vegetated_buffer_ft`); winter DNR rule | — | field nutrient state, application record | warnings | — | `src/farmbench/tools/registry/manure.ts#apply_manure` | source-verified |
| Storage/sell | `manage_manure` | domain `manure` | register facility, status, haul/sell, pile, turn, apply, dispose; capacity-bound | — | manure facility level | fill ratio | sale/compost value | `src/farmbench/tools/registry/manure-storage.ts` | source-verified |
| Nutrient content | — | `manureHandlingEconomics` / `manure-application.ts` | N/P/K derived from manure kg and profile, not caller labels | — | — | — | — | `engine/manure-application.ts`; `grazing.ts#manureHandlingEconomics` | source-verified |
| Distinct from bedding | — | `bedding` care task vs `manureKg` | stale bedding is a health/welfare penalty, never converted to saleable manure | — | `care.lastBedding*`, `manureKg` | welfare/issue | — | `care.ts#beddingStalenessPenaltyPerDay` | source-verified |
| Persists across phase | — | `manureKg` is a herd field | survives tick/phase boundary | tick | `herd.manureKg` | — | — | `livestock-tick.ts`; invariants non-negative | source-verified |

## Trace

1. Each phase adds `head × (daily_manure_kg_per_head / 4)` to `herd.manureKg`;
   for layer `daily_manure_kg_per_head = 0.025`, so 0.025 kg/head/day.
2. Manure persists on the herd record across phases; the tick does not reset it.
3. Removing manure through `manage_livestock action=manure` respects winter
   bans/frozen ground/snow and pays handling cost; the field application tool
   (`apply_manure`) writes N/P/K and enforces setbacks and the winter rule.
4. `manage_manure` adds storage capacity limits and sell/compost paths.
5. Bedding is a separate seam: stale bedding is penalised and never becomes
   saleable manure.
