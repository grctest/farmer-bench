# Stage 2 - Housing and siting: best and worst

**Entity:** `layer`. **Scenario anchor:** 60 hens, coop + range, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Range housing earns the published 1.12 egg premium from persisted lot origin, confinement does not; the housing cap is live; stale bedding is a real health and welfare debit; predation is a live Night draw.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock` accepts `housing` (confined or range) and `housingId`; `manage_predation` exposes controls and recovery. |
| Reachable | PASS | Housing headroom + species cap are checked before cash moves; predator controls and guardian assignment are separate paid tools. |
| Executed | PASS | `eggHousingPremiumMultiplier` reads the bound facility kind or herd seam at egg sale; `beddingStalenessPenaltyPerDay` and `predationRisk` run in the Night tick. |
| Effective | PASS | Free-range eggs multiply price by 1.12; stale bedding costs 0.25 health/day plus a 0.25 poultry extra; fox raids remove head. |
| Observable | PASS | `predationRiskView` publishes risk bands and protection efficacy; `herdDetailView` publishes bedding dryness, capacity and welfare issues ("stale bedding", "overstocked"). |
| Settled / durable | PASS | Herd, bedding condition and predation events persist on `HerdState`. |
| Repeatable | PASS | Bedding refresh via litter chores can be repeated per phase.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Range premium | implicit at `sell_product` / direct channel | product sale path | `sellLivestockProduct` | price multiplier | n/a | egg lot `origin.herdId` -> herd housing seam | sale revenue | `livestock_sales` credit | `registry-livestock-sales.ts#eggHousingPremiumMultiplier`; `housing.ts#eggPremiumMultiplierFor` | source-verified |
| Cap | `buy_livestock` | before mutation | `checkHousingCapacity` | reject | n/a | unchanged | capacity data | none | `housing.ts#checkHousingCapacity`; `livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Bedding | `perform_species_chore manage_litter` | species detail registered | `performSpeciesChore` | `recordCareTask(...,'bedding')`, litter condition | `advanceSpeciesChoresNight` decays litter 2/night | `speciesDetail`, care ledger | `herdDetailView` bedding dry/stale | chore cost posted | `care.ts#beddingStalenessPenaltyPerDay`; `species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Predation | `manage_predation install / assign guardian` | predation domain | `predationRisk` | Night kill draw | `livestock-tick.ts` predation draw | `herd.predation.controls/events`; herd head | `predationRiskView` band | disposal/restock costs | `predation.ts#predationRisk` | source-verified |
| Overstock | any head add | buy + welfare | `herdWelfare` | space score 25/20/10/0 at 0.6/0.85/1.0 density | n/a | health/condition | `issues: overstocked` | welfare premium | `livestock-welfare.ts#herdWelfare` | source-verified |

## Findings in this stage

None specific. (The species-blind thermal band is filed under Stage 4 as L-F07.)

## Positive evidence

- The premium is decided from the persisted egg-lot origin herd, never from a caller `premium` argument (`eggHousingPremiumMultiplier` walks `lot.origin.herdId`).
- A confinement facility never earns the range premium even if the herd seam says `range`: `herdHousingSeams(facility.kind).housing` is the authority.
- Stale bedding (`careStatus.lastBeddingDays > 7`) is not a notice-only state: it feeds welfare (`beddingScore = 3`) and the Night health penalty.

## Negative evidence / gaps

- No layer-specific bedding chore exists in `SPECIES_CHORES`; bedding refresh rides on the poultry `manage_litter` chore, so an agent looking for "refresh bedding" must discover the litter route.
- Overcrowding past the 1,500 cap is impossible through `buy_livestock`, but a hatchery placement checks housing capacity separately (`placeChicks` -> `checkHousingCapacity`), so both entry points are covered.
