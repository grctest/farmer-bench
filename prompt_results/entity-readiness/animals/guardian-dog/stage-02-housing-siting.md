# Stage 2 - Housing and siting (best and worst)

**Verdict: pass**, with one **brief correction**: the brief's "deliberately no housing cap entry" premise is false in current source. A housing cap exists and is enforced. Yard siting is a persisted flag record, not a purchasable yard asset.

## What the brief expects

- A secure yard with shelter, water and safe containment; worst siting is unsecured, no shade/shelter, or unreachable from the guarded herd.
- No housing cap entry, handled safely (no implicit unlimited cap, no crash when `HERD_HOUSING_CAPS` is consulted).
- Yard assignment and shelter persisted; `herdWelfare` (or an equivalent health path) reads outdoor exposure rather than assuming indoor housing.

## What the source does

- **Housing cap (brief correction, GD-03 family):** `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` contains `guardian_dog: WORKING_DOG_CAP` (4), mirrored in `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`. There is no missing entry and no implicit unlimited cap. The cap is the density denominator in `livestock-welfare.ts#herdWelfare` (`density = head / cap`) and in the heat path (`densityRatio = head / housingCap`).
- **Yard siting:** a new dog herd gets `yardSiting: {secured, sheltered, water}`. Default `housing: 'confined'` yields `secured: true`, `sheltered: true` (confined) and `water` from starter reserve (>0). `housing: 'range'` yields `secured: false` and `sheltered` only with a housing structure.
- **Repair / water:** `perform_species_chore choreId=repair_yard` (12,000c) rewrites the siting record to `secured: true, sheltered: true` and preserves/derives water; `choreId=water_yard` (400c) adds 40 L and sets `water: true`. Both live in `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`.
- **Consumers:** `species-husbandry.ts#guardianWalkReduction` returns 0 when `secured` or `sheltered` is false; `livestock-welfare.ts#herdWelfare` deducts 2/2/1 care points and publishes `inadequate guard yard`; `species-husbandry.ts#speciesChoreAlerts` publishes a `yard_siting` alert with an enabling tool.
- **Thermal shelter is a different seam:** `shelterKind` (`open|windbreak|shelter|barn`) feeds `livestock-tick.ts#thermalReserveForHerd` and is written by `manage_livestock action=shelter` or by a housing facility. `yardSiting.sheltered` is **not** read by the thermal path.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| Cap read | buy / tick / welfare | engine + tool tables | `#buyLivestock`, `#herdWelfare`, `#thermalReserveForHerd` | none | `HERD_HOUSING_CAPS` | cap appears in refusal data | none | source-verified |
| Yard siting | `buy_livestock` | order 81.1 | `#buyLivestock` | writes `yardSiting` on a new row | `HerdState.yardSiting` | welfare issue + `yard_siting` alert | none | source-verified |
| Repair yard | `perform_species_chore choreId=repair_yard` | order 94.7, `M/A/E` | `#performSpeciesChore` | siting rewrite, 12,000c labour debit | `yardSiting`, `speciesDetail.lastChore*` | chore alert | debit `labor`, credit `cash` | source-verified |
| Water yard | `perform_species_chore choreId=water_yard` | order 94.7 | `#performSpeciesChore` | +40 L, water stamp, 400c | `waterReserveL`, `yardSiting.water`, care `water` | chore alert | debit `labor`, credit `cash` | source-verified |
| Thermal shelter | `manage_livestock action=shelter` | order 81, available with livestock | `registry-livestock-followups.ts` shelter branch | sets `shelterKind` for a fee | `HerdState.shelterKind` | thermal notice | fee ledger | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| A 0-4 housing cap exists for the dog | source-verified | `livestock-constants.ts#HERD_HOUSING_CAPS` |
| No crash or unlimited cap when the cap is consulted | source-verified | `herdWelfare`, `thermalReserveForHerd` |
| Siting flags are persisted and bounded by invariants | source-verified | `state/herd-state.ts:249`, `invariants-livestock.ts:147-157` |
| Welfare reads outdoor siting | source-verified | `livestock-welfare.ts#herdWelfare` |
| Thermal relief reads `shelterKind`, not yard siting | source-verified | `livestock-tick.ts#thermalReserveForHerd` |
| A prior report treated "no housing cap" as a finding | historical | `prompt_results/entity-readiness/animals/guardian-dog/findings-and-fixes.md` GD-03 (now refuted) |

## Findings

- No open housing-cap defect. GD-03 is a **brief correction**, not a missing mechanism.
- **GD-19 (Medium)** and **GD-24 (Medium)** are adjacent: the sticky yard-water flag and the poultry fox-raid path. See `findings-and-fixes.md`.
- **Low observation:** a default confined purchase is stamped `secured` and `sheltered` before any yard structure exists; the siting record is an abstract flag rather than a physical asset. This is a modelling simplification, not a code defect.
