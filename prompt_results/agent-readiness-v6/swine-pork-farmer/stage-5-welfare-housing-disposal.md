# Stage 5 - Welfare, housing and disposal: the pen, the predator and the deadstock clock

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 5.1 | `get_welfare_report` is registered at order 91, phase `*`, and returns the derived per-herd or farm welfare index with band, minimum-standard flag and premium multiplier. | source-verified | `src/farmbench/tools/registry/animal-care.ts:875-919` |
| 5.2 | The welfare index is one 0..100 derivation: space (25/20/10/0 by density against the species housing cap), housing points, 20% of health, bedding, dairy SCC, care and procedure history. Swine `HERD_HOUSING_CAPS` is `100`. | source-verified | `src/farmbench/engine/livestock-welfare.ts:58-234`; `src/farmbench/engine/livestock-constants.ts:57` |
| 5.3 | Minimum standard is `50` (no-discount floor) and the processor outlet enforces it; the premium floor is `65` with a max `8%` premium. | source-verified | `src/farmbench/engine/livestock-welfare.ts:17-27, 64-90`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| 5.4 | Housing kinds are `freerange|pasture|confinement|freestall|brooder|pen`; confinement is the indoor layers/swine system with 2 c/head-day housing cost, 12 welfare points and no predation. | source-verified | `src/farmbench/engine/housing.ts:188-285` |
| 5.5 | The housing guide's `housingCostCentsPerHeadDay`, `feedMultiplier`, `nightHealthBonus` and `predationTakeSharePerNight` have **no consumer** in `src/`; only `welfareHousingPoints`, the facility defaults and `eggPremiumMultiplier` are read. | source-verified | `src/farmbench/engine/housing.ts:138-157`; repository-wide search (see verification.md) |
| 5.6 | `create_housing` posts no capital or ledger entry and `state.housings` is not part of `computeNav` structures; housing capacity is free. | source-verified | `src/farmbench/tools/registry/housing.ts:343-406`; `src/farmbench/engine/scoring.ts#computeDetailedNav` |
| 5.7 | `manage_predation` is registered by `predationToolEntries` and implements `register`, `install`, `dispose`, `hygiene`, `risk`, `status`; swine can be registered like any herd. | source-verified | `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/engine/predation.ts:199-209` |
| 5.8 | Predation risk caps at 0.2/night; controls decay to a 0.3 floor; uncollected carcasses add up to +0.5 attractance. Kills are recorded as death movements so the disposal clock sees them. | source-verified | `src/farmbench/engine/predation.ts` (per `lat.md/livestock-systems.md:203-209`) |
| 5.9 | The `enableDisposalCompounding` run flag is declared on `ExtendedSystemsState` and validated by the invariants, but no runtime code reads it. The Night caller `disposalCompoundingNight` runs unconditionally and `advanceDisposalCompounding` charges stale deadstock without consulting the flag. | source-verified | `src/farmbench/engine/livestock-husbandry.ts:48, 1658-1750`; `src/farmbench/engine/finance-system.ts:176`; `src/farmbench/engine/finance/lifecycle-night.ts:41-47`; `src/farmbench/engine/state/invariants-extra.ts:2738-2742` |
| 5.10 | Overdue deadstock compounds toward `DISPOSAL_COMPOUND_CAP_CENTS` with a pathogen-outbreak draw and a neighbour complaint, guarded by a persisted single-writer key set. | source-verified | `src/farmbench/engine/livestock-husbandry.ts:1631-1755` |
| 5.11 | Swine manure handling is charged at `1` cent/head/day on Night (cash debit, labor credit) when cash allows. | source-verified | `src/farmbench/engine/livestock-tick.ts:1689-1714`; `src/farmbench/engine/livestock-constants.ts:49` |

## Per-stage trace

- **Tool / schema:** `get_welfare_report`, `create_housing`, `move_herd`, `assign_pasture`,
  `manage_predation`, `manage_manure` / `apply_manure`, `remove_manure`, `clean_incident`,
  `remediate_pen`, `pen_cleaning`.
- **Registration / availability:** `get_welfare_report` phase `*`; housing tools `M/A/E`;
  predation group via its own entries; `apply_manure` every phase.
- **Handler:** animal-care welfare invoke; housing invokes; `managePredation`; manure tool.
- **Engine mutation:** welfare is derived (no write); housing append / herd binding;
  predation seam events and kill/death movements; manure pool and application records.
- **Scheduler / Night caller:** `advancePredationNight`, `disposalCompoundingNight`,
  `advanceManureStorageNight`, swine manure handling in the livestock tick.
- **Persisted state / invariants:** `predation` seam (`assertPredationState`), disposal
  settlement keys, manure records/plan (`assertManure*`), housing occupancy.
- **Observation / alert:** `get_welfare_report`, predation alerts, `HERD_ATTRITION`, manure
  alerts, `get_waste_status`, `get_manure_status`.
- **Ledger / NAV:** manure handling and disposal charges post to cash; welfare feeds the sale
  premium and processor floor; manure-storage facilities are priced in NAV through
  `manureFacilityNavValueCents`.
- **Source symbols:** `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:93`),
  `advanceDisposalCompounding` (`src/farmbench/engine/livestock-husbandry.ts:1658`),
  `managePredation` (`src/farmbench/engine/predation.ts`).
- **Evidence class:** source-verified.

## Stage result

**Partially functional.** Welfare scoring, the processor welfare floor, predation controls and
deadstock settlement are real and reachable for swine. Two economics gaps remain:

- The housing guide advertises per-head-day housing cost and feed/predation/health modifiers
  that are never consumed; confinement housing is free to create and costs nothing per day
  (SW-07).
- The documented `enableDisposalCompounding` gate is dead: deadstock compounding charges run
  even when the flag is absent or false (SW-06). The charge itself is correctly once-keyed per
  night.
