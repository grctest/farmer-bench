# Stage 02 — Housing and siting (best and worst)

**Verdict: Partially functional (source-verified).**

The range premium, density cap, overcrowding penalty and stale-bedding penalty
are all live. One gap: the `range` choice is per-purchase and is not
retroactively tied to a bound facility kind, so the premium follows the herd
flag/facility rather than a fully sited range premise (see L-F5 notes below).

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Range egg premium 1.12 | — (settlement term) | applied in `sellLivestockProduct` when `productId === 'eggs'` | `eggHousingPremiumMultiplier` reads persisted herd housing/facility; caller `eggPremium` ignored | — | `herd.housing`, `herd.housingId` → `state.housings[].kind` | `eggLay.eggPremiumMultiplier` in observation; `housingKind` / `housingGradeLabel` | `settlementStageMultiplier` multiplies shell × housing premium | `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier` | source-verified |
| Confined loses premium | same | `herdHousingSeams('confinement').housing === 'confined'` → multiplier 1 | — | — | — | observation `housingKind: 'confinement'` | 1.0 | `eggHousingPremiumMultiplier`, `housing.ts#herdHousingSeams` | source-verified |
| Species housing cap 1500 | `buy_livestock`, `place_chicks` | applied on both buy and chick placement | `HERD_HOUSING_CAPS.layer = 1500`; out-of-range `HOUSING_CAP_EXCEEDED` / `HOUSING_FULL` | tick density denominator | `herd.head` | rejection `{speciesCap, currentHead, requested}` | before ledger | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `poultry.ts#placeChicks` | source-verified |
| Facility capacity | `create_housing` / `buy_livestock housingId` | `checkHousingCapacity` | assigned head + requested > `capacityHead` → reject | occupancy map | `state.housings[].capacityHead` | rejection | before ledger | `src/farmbench/engine/housing.ts#checkHousingCapacity` | source-verified |
| Overcrowding penalty | — | nightly in `advanceHerdForTick` | `densityRatio = headAfterFox / housingCap`; `overstock > 0` above 0.85 | tick | `conditionScore`, `healthPct` | `overstock` / house alerts | mortality/condition | `livestock-tick.ts#advanceHerdForTick` | source-verified |
| Range predation risk | `manage_predation` / `get_predation_status` | `predationRisk` nightly | fox raid take share each Night for `range` herds; controls reduce risk | `applyFoxRaid` at tick; `advancePredationNight` | `predation` seam, head loss, movement | `predationRiskView` risk band + controls | value write-down on kill | `src/farmbench/engine/predation.ts#predationRisk` | source-verified |
| Stale bedding (>7d) penalty | `manage_litter`/`bedding` chore | `daysSinceBedding > 7` | `beddingStalenessPenaltyPerDay` returns 0.25; applied in `finalizeHerdTick` (`adjustedHealthPct` `care`) and `herdWelfare` score 3 | Night litter decay (`advanceSpeciesChoresNight`) | `care.lastBeddingYearIndex/Day`, `speciesDetail.litterConditionPct` | `herdWelfare` issue `stale bedding`; care overdue notice | — | `src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay`; `livestock-welfare.ts#herdWelfare` | source-verified |

## Trace

1. `buy_livestock housing` accepts only `confined` (default) or `range`;
   unknown strings → `VALIDATION_ERROR` with `allowed`.
2. `eggHousingPremiumMultiplier` resolves the persisted facility kind first,
   then `herd.housing === 'range' ? 'freerange' : 'confinement'`. It passes
   through `herdHousingSeams` (freerange/pasture → range) and returns
   `eggPremiumMultiplierFor('freerange') = 1.12` or `confinement = 1`.
3. The premium is folded into `settlementStageMultiplier` only for `eggs` and
   is derived from persisted housing — caller `eggPremium`/`eggPremiumPct`
   arguments are echoed in `ignoredCallerArgs`.
4. Stocking density is re-derived nightly; over 0.85 of the 1,500 cap raises
   `overstock`, which feeds condition/health/mortality in `settleMortality`.
5. Stale bedding is a real state penalty, not just a notice: health is docked
   through `adjustedHealthPct` and welfare through `herdWelfare`.

## Worst-case checks

- **Caged/confinement**: lowers egg settlement by 12% versus range (1.0 vs 1.12).
- **Overcrowded**: >0.85 density raises `overstock` and condition/health/mortality
  penalties.
- **Range compromised**: ranges are exposed to fox raids through
  `predationRisk`/`applyFoxRaid`; controls and guardian dogs reduce it.

## Gap

- Range vs confinement is not validated against the facility's actual paddock
  area/siting at the moment of purchase; a `range` flag on a herd with no
  paddock still earns the premium. Documented as L-F9 (Low) in
  `findings-and-fixes.md`.
