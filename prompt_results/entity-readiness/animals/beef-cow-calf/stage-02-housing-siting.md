# Stage 2 - Housing and siting: best and worst

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, pasture + hay barn, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** The 40-head cap is live, pasture rotation is persisted and enforced, overstocking is priced through condition and mortality, and THI heat is computed for breeding and welfare.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `buy_livestock housing/housingId`; `move_herd` / `rotate_pasture` / `graze_paddock`; `apply_manure`; shelter actions. |
| Reachable | PASS | Housing headroom and cap checked at purchase; paddocks start rested.
| Executed | PASS | `advancePaddocksNight` gains rest and regrowth; `grazePaddock` enforces rest/residual and standing location.
| Effective | PASS | Overstocking lowers condition and raises mortality; grazing consumes standing biomass; a not-rested paddock is refused.
| Observable | PASS | Stocking density AU/ha, overstocking penalty, paddock rest/residual readouts; welfare issues.
| Settled / durable | PASS | Paddock rest days, biomass and herd `paddockId` persist.
| Repeatable | PASS | Rotation repeats across phases.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Cap | `buy_livestock` | before mutation | `checkHousingCapacity` | reject | n/a | unchanged | capacity | none | `housing.ts#checkHousingCapacity` | source-verified |
| Move | `move_herd` / `rotate_pasture` | livestock owned | grazing handler | persists `HerdState.paddockId` | n/a | location | result | cost | `grazing.ts#checkRotation` | source-verified |
| Graze | `graze_paddock` | herd in paddock | `grazePaddock` | consumes biomass, parasite pressure | `advancePaddocksNight` | paddock state | residual/rest | none | `grazing.ts#grazePaddock` | source-verified |
| Overstock | Night | every herd | `overstockingConditionPenalty`, `overstockingMortalityUplift` | condition/health/mortality | `advanceHerdForTick` | health/condition | welfare issues | none | `housing-grazing.ts#stockingDensityAuHa` | source-verified |
| THI | breeding / welfare | every herd | `heatStressIndex` | conception and gestation-loss penalties; thermal load | `advanceHerdForTick` | herd health | status | none | `livestock-breeding.ts#thiConceptionPenalty` | source-verified |

## Findings in this stage

None numbered. The pre-purchase THI brief is incomplete: `get_livestock_guide` publishes `forecast.tMaxC`/`tMinC` but not THI or pasture capacity, so an agent sees weather but must compute heat stress itself.

## Positive Evidence

- Rotation is real state, not a notice: a paddock that has not rested the required 21 days is refused, and a herd can only graze the paddock it stands in.
- Overstocking is priced through condition and a mortality uplift, not a flat fee.
- Pasture biomass is capped and regrows in season, so a herd cannot strip a field silently.

## Negative evidence / gaps

- The guide's THI/pasture-capacity brief gap above.
- Poultry-style `HERD_HOUSING_CAPS` is duplicated from the buy-side registry; `divergentHerdCapacitySpecies` has no live caller, so drift is only caught by tests.
