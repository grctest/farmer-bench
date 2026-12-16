# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are eligible species, registration state, due chores, intervals, costs and health effects visible, and is the guardian-dog herd reachable through public acquisition?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_species_status`, `get_herd_status` (`foundation.ts:282`), `get_welfare_report`, `get_observation` |
| Registration | `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` |
| Engine | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (line 176: brooder 900c/7d, litter 1400/14, eggs 700/1, hoof 1600/60, parasite 1800/45, walk 800/7, repair_yard 12,000/30, water_yard 400/1, mortality_pickup 1200/7; health deltas 1/2/0/2/3/1/…), `#speciesChoreAlerts` |
| Reachability | guardian dogs are ordinary working-dog herds (species gate `working_dog`/`dog`); they are acquired like other livestock through `buy_livestock`, not a special opening state |
| Persisted state | `herd.speciesDetail`, yard siting, care ledger |
| Observation | due chores, litter, egg buckets, health
| Ledger/NAV | read-only
| Invariant | `assertLivestock`, `assertCropAnimalCareState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
