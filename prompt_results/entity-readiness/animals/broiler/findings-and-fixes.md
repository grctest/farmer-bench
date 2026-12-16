# Findings and fixes - broiler

## B-F1 - Brooder warmth is chore-mediated, not a physical brooder state (Medium, open)

- Evidence: brooder checks are `SPECIES_CHORES.check_brooder` in `src/farmbench/engine/species-husbandry.ts` (900c / 7 days / +2 health); a recorded temperature outside 24-35 C costs one health point in `advanceSpeciesChoresNight` (source-verified). There is no brooder housing kind in `src/farmbench/engine/housing.ts#HOUSING_KINDS`.
- Impact: a "warm brooder vs cold brooder" comparison is only reachable through chore discipline, not siting.
- Fix: `src/farmbench/engine/species-husbandry.ts` - expose brooder temperature as a persisted herd field and price it in `advanceHerdForTick`; or document explicitly in `lat.md/livestock-systems.md` that the brooder is a chore, not an asset.
- Regression: positive - a cold brooder raises chick mortality; negative - a warm brooder leaves gain unchanged.

## B-F2 - HPAI natural draw is very rare in one year (Medium, resolved-as-designed)

- Evidence: `POULTRY_HPAI_ANNUAL_RISK = 0.001` enabled for broilers (source-verified).
- Fix: none required; expose the rate in the poultry health readout. The operator `report_disease` path remains the deterministic catastrophe route.

## B-F3 - Phase-boundary drift (RESOLVED)

- Evidence: `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` is documented as the single operative boundary (21/42 d), consumed by `evaluateRation` and `livestock-husbandry.ts` (source-verified). The planning prose (0-14/14-28/28-63) is stale. Do not re-report as open.

## B-F4 - Chores charge labour but qualification binding is unproven (Medium)

- Fix: `src/farmbench/engine/task-assignments.ts#planChore` - require an available qualified hand for species chores (or record the owner hours), mirroring the apiary `HB-01` finding in `animals-09`.
- Regression: positive - an exhausted/unqualified crew blocks the chore; negative - a fit owner can still do it.

## B-F5 - No fixed-seed broiler year (audit limit)

- Consequence: Effective/Settled/Repeatable gates are unproven, not passed.
