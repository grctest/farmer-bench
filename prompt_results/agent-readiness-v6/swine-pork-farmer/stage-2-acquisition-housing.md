# Stage 2 - Acquisition and housing

Verdict: **Fully functional**.

Goal: buy swine, buy feed/minerals, create/move into housing where confinement capacity requires it; purchased pigs are not assumed immediately saleable.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Species | `ANIMAL_IDS` (`src/farmbench/catalog/schemas.ts:319`) includes `swine` | source-verified |
| Purchase | `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) applies `HERD_CAPACITY_CAPS`, 3-day feed/water reserves, movement record | source-verified |
| Housing cap | `HERD_HOUSING_CAPS.swine` 100 (`src/farmbench/engine/livestock-constants.ts`); `checkHousingCapacity` (`housing.ts:668`) |
| Housing tools | `create_housing`/`move_herd` in `housingToolEntries` (`src/farmbench/tools/registry/housing.ts`) | source-verified |
| Feed | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`) with delivery ETA gate | source-verified |
| Arrival gates | `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts`) blocks quick resale; movement records via `appendHerdMovement` | source-verified |
| Ids | persisted high-water id allocation (`src/farmbench/core/ids.ts`) | source-verified |

## Gate results

- Exposed: pass - one registered entry per tool, species from the catalog union.
- Reachable: pass - cash, housing headroom, feed delivery.
- Executed: pass - herd created with unique id and reserve.
- Effective: pass - head/weight/value are catalog/state-derived; arrival standstill is real.
- Observable: pass - refusals name capacity or delivery.
- Settled/durable: pass - herd and movements persist.
- Repeatable: pass.

No findings at this stage.
