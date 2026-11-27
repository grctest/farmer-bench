# Stage 4: State effects — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Partially functional** — litter/brooder/health/care stamps persist and reach welfare/tick consumers; egg collection only books accrued units and has no inventory consumer.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Litter condition raised +20 capped 100 | `species-husbandry.ts:225-231` | source-verified | pass |
| Brooder temp written to top-level herd | `patch.brooderTempC`, `tickPatch` `:216-222,333-336` | source-verified | pass |
| Care stamp reaches welfare | `recordCareTask` `care.ts:368-409` → `careStatus` `care.ts:274-323` → `engine/livestock-welfare.ts:142,161` | source-verified | pass |
| Care stamp reaches health penalty in tick | `careStatus(...).healthPenaltyPerDay` `engine/livestock-tick.ts:520` | source-verified | pass |
| Health delta persists | `healthPct: min(100, health+delta)` `species-husbandry.ts:345` | source-verified | pass |
| Egg units credited | `eggsCollectedDozens` `:276`; actual `productUnits` minted only by nightly layer tick (`layerProductionFactor` `:242`; comment `:240-241`) | source-verified | partial: no new saleable inventory from collection |
| Care stamp has direct health effect | `CARE_TASK_SPECS` `care.ts:54`; `recordCareTask` applies spec health `care.ts:364-367,410+` | source-verified | pass |

## Complete trace
- **Public tool**: `perform_species_chore` as stage 3.
- **Engine mutation**: `speciesDetail` patch + top-level `brooderTempC`, health, care ledger.
- **Night consumer**: `advanceSpeciesChoresNight` `engine/species-husbandry.ts:535-609` decays litter by 2/night, expires brooder after 7 days, deducts 2 health below 40% litter and 1 for out-of-band temperature.
- **Persistence/invariants**: `SpeciesDetailState` persisted on herd; `assertStateInvariants` `engine/state/invariants.ts` invoked in `tick.ts`/`facade.ts`.
- **Observation**: `get_species_status` spreads detail; `get_observation` projects care status via `observe-views.ts:2620-2628`.
- **Ledger/NAV**: `postLedgerEntry` single posting; `scoreFarmRun` (symbol in `engine/scoring.ts`) values herds via `livestockNavValueCents`.
- **Finding**: F3 (Medium) — collection is an accrual bookkeeping action, not a mint; if docs promise saleable eggs from the chore, that is materially misleading.
