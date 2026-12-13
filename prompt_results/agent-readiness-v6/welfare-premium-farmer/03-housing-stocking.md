# Stage 3 - Housing and stocking

Persona reads the housing guide and keeps stocking humane. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `get_herd_guide` | `src/farmbench/tools/registry/housing.ts:1080-1091` -> `getHousingGuide` (`housing.ts:293-301`) | `*` |
| `create_housing` | `housing.ts:1092-1104` | capacity/condition validated (`validateHousingState:317-...`) |
| `move_herd` | `housing.ts:1105-1116` -> `invokeMoveHerd:427-...` | capacity + failed-barn headroom + fence gate |
| `assign_pasture` | `housing.ts:1323-...` -> `validatePastureAssignment` (`577-609`) | acres, failed infrastructure, standing crop, energy use |
| `check_rotation` / `rotate_pasture` / `graze_paddock` | `housing.ts:1130-1154,1298-1322` | 21-day rest, fence, water-freeze gates |
| Density/AU helpers | `housing-grazing.ts#AU_PER_HEAD_BY_SPECIES` (`37-45`), `#stockingDensityAuHa` (`96-105`), `#overstockingConditionPenalty` (`111-125`), `#overstockingMortalityUplift` (`128-134`) | live in `livestock-tick.ts:1307-1323` |
| Housing matrix | `housing.ts#HOUSING_GUIDE_MATRIX` (`193-290`), `#HOUSING_FULL` (`71`) | welfare points 10-20 |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | all six tools registered once, M/A/E (guide `*`) | pass | entries above | source-verified |
| Reachable | move checks capacity, failed barns and fence | pass | `462-508` | source-verified |
| Reachable | pasture assignment bounded by field acres and failed infrastructure | pass | `577-609` | source-verified |
| Effective | housing kind changes welfare points, health bonus, disease mortality, predation, egg premium and feed use | pass | `HOUSING_GUIDE_MATRIX`, `herdWelfare:112-122` | source-verified |
| Effective | overstocking changes condition and mortality in the Night tick | pass | `livestock-tick.ts:1307-1323` | source-verified |
| Effective | 21-day paddock rest enforced on rotation | pass | `rotate_pasture` handler, `grazing.ts#restPaddock` | source-verified |
| Effective | residual limits and stocking pressure in grazing | pass | `creditGrazedIntake` (`617-642`, nominal-value cap), `grazing.ts` | source-verified |
| Effective | welfare space score uses the real housing capacity | **partial** - it uses the global `HERD_HOUSING_CAPS` species cap, not the assigned housing's `capacityHead` (WP-09, Low) | `livestock-welfare.ts:101-110` | source-verified |
| Observable | guide rows and provenance | pass | `getHousingGuide` | source-verified |
| Durable | housing/paddock invariants | pass | `assertHousingInvariants` (`736-...`) | source-verified |

## Trace

1. `get_herd_guide` returns the matrix rows (costs, mortality, welfare points, facility defaults) with provenance.
2. `create_housing` validates kind/capacity/condition and appends a housing record.
3. `move_herd` resolves the herd and housing, gates a broken paddock fence, subtracts failed-barn capacity (20 head each, capped once per physical barn), checks capacity, then stamps `housingId`, housing seam (`housing`, `shelterKind`) and optional paddock.
4. `assign_pasture` validates the field (acres, failed infra, standing crop, energy use) and marks the field pasture.
5. `rotate_pasture` moves a herd onto a rested paddock, requiring the 21-day rest, destination fence/water and capacity; the vacated paddock is rested.
6. At Night, the tick derives stocking density from head, AU per head and pasture hectares, and applies condition penalty and mortality uplift above the sustainable density.

## Notes

- `move_herd` accepts `heated`/`waterHeated` booleans and stamps the water seam without a heater purchase (caller-persisted equipment fact).
- Housing welfare points: pasture/freerange 20, confinement/freestall/brooder 12, pen 10; only >= 20 avoids the 'confined' issue.
