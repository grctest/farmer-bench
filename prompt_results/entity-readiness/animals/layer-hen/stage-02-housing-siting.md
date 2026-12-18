# Stage 2 - Housing and siting: best and worst

Verdict: **Partially functional.** Range-vs-confinement is priced and dangerous in the live
tick, stale bedding costs health, and density is bounded. But the documented housing matrix
is only partly consumed, hatchery placement can exceed the species cap, and there is no
`coop` housing kind.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 2.1 | Range layers earn the 1.12 egg premium at sale | source-verified | `engine/housing.ts:196,299` `eggPremiumMultiplierFor`; consumed at `registry-livestock-sales.ts:313-327,737-740,1230` | Confirmed |
| 2.2 | The premium is decided from persisted housing (facility kind or herd `housing`), never a caller argument | source-verified | `registry-livestock-sales.ts:313-327`; `eggPremium`/`eggPremiumPct` are echoed as ignored (`487-516`) | Confirmed |
| 2.3 | Confinement gets no premium | source-verified | `housing.ts:212,228` (1 for confinement and pen) | Confirmed |
| 2.4 | Range flocks face fox raids and get a health bonus | source-verified | `livestock-tick-helpers.ts:33-79` `applyFoxRaid`; `livestock-tick.ts:1302-1305` `rangeBonus` | Confirmed |
| 2.5 | Range feed cost is higher | source-verified (matrix) / partial live | `housing.ts:195` `feedMultiplier: 1.08`; the live winter path uses `winterRationForHousing` (`livestock-tick.ts:1357-1385`), but the matrix `feedMultiplier` itself has no consumer | Partial, LH-F7 |
| 2.6 | Overflow is an explicit code | source-verified | `housing.ts:66` `HOUSING_FULL`; `buyLivestock` returns the structure's capacity code (`registry-livestock-sales.ts:1898-1916`) | Confirmed |
| 2.7 | Species cap is the denominator of the welfare space score | source-verified | `livestock-welfare.ts:98`; bands at `livestock-systems` doc line 71 (source: `livestock-welfare.ts`) | Confirmed |
| 2.8 | Overdensity costs condition and lives | source-verified | `livestock-tick.ts:1127-1133` (`overstock`), 1336-1340 (grazing), `settleMortality` inputs (`livestock-tick-helpers.ts:456-468`) | Confirmed |
| 2.9 | Bedding older than 7 days costs health | source-verified | `care.ts:464-470` `beddingStalenessPenaltyPerDay`; applied `livestock-tick.ts:566-568,591-603` | Confirmed |
| 2.10 | Bedding feeds welfare, not just a notice | source-verified | `livestock-welfare.ts` bedding component reads the care ledger (`lat.md/livestock-systems` line 71); `herdWelfare` called at `livestock-tick.ts` via sale/processor paths | Confirmed (component), runtime not probed |
| 2.11 | Wet-cold bedding penalizes layers after 7 days | source-verified | `livestock-husbandry.ts` `BEDING_DRY_DAYS`/`beddingShort`; `livestock-tick.ts:375-388` `poultryBedding` 0.25 health debit | Confirmed |
| 2.12 | Predation risk applies to a range flock | source-verified (opt-in) | `engine/predation.ts:373` `predationRisk`, `advancePredationNight` (Night pass `labor-system.ts:539`); requires `manage_predation action=register` (`predation.ts:237`) | Confirmed opt-in |
| 2.13 | The catalog `coop + range` is representable | source-verified | `housing.ts:19-36` has no `coop` kind; the closest are `freerange`, `confinement`, `brooder` | Low finding LH-F19 |
| 2.14 | Hatchery placement respects the 1,500 species cap | source-verified | `poultry.ts:481-495`: the species cap is checked only when no housing structure is bound; with a structure only `checkHousingCapacity` runs | Medium finding LH-F6 |
| 2.15 | Confinement is charged its published 2 cents/head-day housing cost | source-verified | `housing.ts:229` `housingCostCentsPerHeadDay: 2`; no consumer found in `src/farmbench` | Medium finding LH-F7 |

## Trace

- **Public tools** - `buy_livestock` (housing choice), `create_housing` (housing tool group,
  `housingToolEntries`), `manage_livestock action:shelter`/`microclimate` (shelter kind and
  brooder), `manage_predation`, `manage_water`, `perform_species_chore` (litter, pen).
- **Registration/availability** - `manage_livestock` is available only with a herd
  (`livestock.ts:98`); `create_housing` is in the housing tool group. `manage_predation` is
  always registered (`predation.ts` registry entry order in `predationToolEntries`).
- **Handler/engine mutation** - `buyLivestock` persists `housing`/`housingId`;
  `herdHousingSeams` reconciles range/confined and shelter; `applyFoxRaid` mutates head;
  `finalizeHerdTick` applies bedding and thermal penalties; `herdWelfare` scores space and
  facilities.
- **Scheduler/Night caller** - `advancePredationNight` (`labor-system.ts:539`), the livestock
  daily tick (`createLivestockSystem`, `livestock.ts:394`) which runs in every phase through
  the system list, and `advanceSpeciesChoresNight` (`labor-system.ts:548`).
- **Persisted state/invariants** - `HerdState.housing`, `housingId`, `shelterKind`,
  `predation`, `care` ledger; `assertHousingInvariants` and `assertLivestock`
  (`invariants.ts:162-163`).
- **Observation/alert** - housing capacity in `HerdDetailView` (`observe-views.ts:4123`);
  `poultry:housing:<id>` alert when a registered flock has no coop (`poultry.ts:919-931`);
  `HOUSING_FULL`, `HERD_ATTRITION`, `CARE_OVERDUE`, `FOX_RAID`, `PREDATOR_PROOFED`.
- **Ledger/NAV settlement** - housing structures are assets in `structures`; bedding cost is
  posted through the care task ledger (`CARE_EXPENSE_ACCOUNTS.bedding`); fox losses settle
  through mortality/book-value write-off.
- **Exact source symbols** - `HOUSING_GUIDE_MATRIX`, `herdHousingSeams`,
  `eggPremiumMultiplierFor`, `applyFoxRaid`, `beddingStalenessPenaltyPerDay`,
  `predationRisk`, `checkHousingCapacity`, `HERD_HOUSING_CAPS`.
- **Evidence class** - source-verified; no runtime re-probe.
