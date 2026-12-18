# Stage 2 - Housing and siting: best and worst

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Best housing is a coop with range access, the only configuration earning the
1.12 egg premium from `eggPremiumMultiplierFor`. Worst is an overcrowded house,
a coop past the cap, or range compromised by predation/contamination.
`HERD_HOUSING_CAPS` must be enforced by a live caller, density and facility
availability must reach `availableToolsForState`, and bedding older than 7 days
must flip to "stale bedding" with a health or welfare penalty, not just a notice.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `create_housing`, `move_herd`, `fence_check`, `rotate_pasture` in `src/farmbench/tools/registry/housing.ts#housingToolEntries`; `buy_livestock` `housing`/`housingId` args. |
| Registration / availability | `create_housing` (81.3) and `move_herd` (81.4) have no `available` predicate or prerequisite; density is *not* consulted by `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | `src/farmbench/tools/registry/housing.ts#invokeCreateHousing` (258), `#invokeMoveHerd` (423). |
| Engine mutation | `create_housing` appends a `HousingState` (free: no cash or ledger check). `move_herd` validates the housing exists, checks `checkHousingCapacity`, then rewrites `herd.housingId`, `herd.housing` and `herd.shelterKind` from `herdHousingSeams(housing.kind)`. |
| Scheduler / Night caller | Facility headroom is also consumed by `src/farmbench/engine/poultry.ts#placeChicks` (`checkHousingCapacity`) and by the daily tick density (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` line 1130). |
| Persisted state / invariants | `state.housings[]` (`HousingState`), `herd.housingId`; `assertHousingInvariants` validates ids, kinds, capacity, condition, occupancy <= capacity. |
| Observation | `get_housing_guide` (`invokeHerdGuide`) publishes `HOUSING_GUIDE_MATRIX` rows; `herdDecisionProjection` publishes welfare components and issues (`overstocked`, `confined`, `stale bedding`). |
| Ledger / NAV | `create_housing` posts nothing. `move_herd` posts nothing (fence repair posts 1,500 c to `repairs`/`cash`). Egg premium is applied at egg sale (`settlementStageMultiplier`). |
| Exact source symbols | `src/farmbench/engine/housing.ts#HOUSING_KINDS`, `#HOUSING_GUIDE_MATRIX`, `#eggPremiumMultiplierFor`, `#herdHousingSeams`, `#checkHousingCapacity`, `#housingOccupancy`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier`; `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade`; `src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay`; `src/farmbench/engine/livestock-husbandry.ts#BEDDING_DRY_DAYS`, `#winterBeddingShortfall`; `src/farmbench/engine/predation.ts#predationRisk`; `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid`. |
| Evidence class | source-verified. |

## Verified mechanics

- Egg premium is state-derived from the bound facility kind (or `herd.housing`):
  `eggHousingPremiumMultiplier` returns `eggPremiumMultiplierFor('freerange')`
  = 1.12 for a range facility and `eggPremiumMultiplierFor('confinement')` = 1
  otherwise. A caller argument cannot claim it. The settled egg lot grade is
  `'free-range A'` (0 grade discount) or `'A'` (0) or `'B'` (0.10 discount).
- `HERD_HOUSING_CAPS` is live: it is the density denominator in
  `advanceHerdForTick` (line 1130), `herdWelfare` (line 98), thermal load
  (line 255), `placeChicks` (481) and husbandry capacity reads. Overstocking
  costs condition, mortality and welfare points.
- Range predation is real but event-driven: `applyFoxRaid` takes
  `FOX_RAID_TAKE_SHARE` (0.03) of ranging flocks on an active `fox_raid` event
  (catalog annual probability 0.06, duration 1 tick), unless
  `herd.predatorProofed`. The optional `predationRisk` seam adds a capped
  nightly risk with priced controls.
- Bedding is a tracked care-ledger state: `beddingStalenessPenaltyPerDay` (0.25
  health/day after 7 days) runs in the Night tick, `herdWelfare` drops the
  bedding component to 3/10 and flags `stale bedding`, and winter stale bedding
  docks bedding-sensitive species (layer included) through `winterBeddingShortfall`.

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | `create_housing`/`move_herd` registered once. |
| Reachable | pass | no prerequisite; a free housing can be created at any time. |
| Executed | pass | move rewrites seam; create appends record. |
| Effective | partial | premium, welfare, density, predation are real; but the housing guide's `feedMultiplier`, `housingCostCentsPerHeadDay`, `predationTakeSharePerNight`, `nightHealthBonus` and `diseaseMortalityPerDay` have no consumer (LH-13); `create_housing` is free (LH-13). |
| Observable / recoverable | pass | welfare issues and the housing guide are visible; `HOUSING_FULL` names capacity. |
| Settled / durable | pass (source) | housing persists; occupancy invariant holds. |
| Repeatable / economical | partial | range is almost strictly better (premium + welfare + zero cost) with only a 6%/yr fox event; confinement pays no advertised cost. |

Stage verdict: **partially functional**. Range premium and welfare are real;
the advertised housing economics and hard layer cap on every path are not.

## Findings touching this stage

- **LH-01 (Critical)** - facility-backed housing admits 60,000 head for a
  1,500-head species and `placeChicks` does not check the species cap.
- **LH-11 (Medium)** - buy-time housing seam mismatch.
- **LH-13 (Medium)** - housing guide constants dormant; housing creation free.
- **LH-16 (Low)** - heat-window alert for layers uses a hardcoded seed.

## Runtime status

Not re-probed. Every claim is from source; no dispatcher call was made.
