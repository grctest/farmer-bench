# Stage 1 — Orientation

## Intended behavior

`lat.md/livestock.md#Herds` says `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons so an agent can see due work without hidden truth; `lat.md/livestock.md#Dairy and processing` adds lactation, SCC and milk-grade lifecycle. `lat.md/tools#Observations` says `buildObservation` projects fields, herds, alerts, deadlines and a bounded opportunity list with `tool`/`label`/`requires`. `lat.md/livestock-systems.md#Genetics and breeding` expects cull values and replacement pressure to be visible. A turnover manager should open a run able to see its herd's age, production, condition and value structure, identify cull candidates, and count empty stalls before committing cash.

## What works now

- `listTools()` exposes 401 tools, including `get_herd_status`, `get_livestock_movements`, `get_genetics`, `get_welfare_report`, `get_observation`, `get_profit_levers`, `buy_livestock`, `cull_livestock`, `process_livestock`, `sell_product` and `get_processor_queue` (seed-1 probe).
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts#herdStatus:142-215`) returns per-herd `head`, `healthPct`, `conditionScore`, `lactationDay`, `breeding`, `gestationDays`, `calvingDate`, `scc`, `mastitis`, `feedReserveKg`, `movements` count, a care block and a `standstill` block.
- `get_welfare_report` publishes `score`, `band`, `premiumMultiplier`, `sccScore`, `spaceScore` and `issues` (probe: score 83, premium 1.041, issue `confined`).
- `get_genetics` publishes `goal`, `ledger` (including `status: 'replacement'` / `'culled'` rows), `ledgerTotal`, `activeHead` and `pedigreeDepthCap`.
- `get_profit_levers` and `get_observation` now rank `dairy` (`tool: manage_livestock`) and `livestock_processing` (`tool: send_to_processing`) once a dairy herd exists — inherited FIXED behavior from the post-v2 pass.
- `get_livestock_movements` lists purchase/sale movement records and a premises id per herd, which is the raw material a standstill clock should use.

## What is broken / missing now

1. **No empty-stall or housing-capacity read.** No registered tool reports housing inventory, `capacityHead`, `housingOccupancy` or free stalls. The opening state has no `housing` field; `create_housing` creates a facility but there is no `get_housing_status` to read it back. `HERD_HOUSING_CAPS`/`HOUSING_KINDS` (`src/farmbench/engine/livestock-constants.ts`, `src/farmbench/engine/housing.ts:31`) exist in the engine but are not published through any observation. The agent cannot answer "how many stalls are empty?" from the public tool surface. (DCR-05)
2. **The observation `herds` view is too thin for a cull decision.** `src/farmbench/engine/observe.ts#buildObservation` publishes only `id, speciesId, head, feedReserveKg, healthPct, waterReserveL, productUnits` and `lactationDay`. Condition, SCC, mastitis, cull value, calving proximity, arrival-standstill countdown and feed-reserve days are all absent from the primary view. The agent must know to call `get_herd_status` separately, and no alert tells it to. (DCR-10)
3. **`get_herd_status` / `get_genetics` default to the first herd (H-001, the opening layer flock).** A bare call returns the layer herd, not the newly bought dairy herd; `get_genetics` without `herdId` returned the layer ledger while the dairy ledger was also present. This is a costly orientation trap for a herd-turnover agent. (DCR-13)
4. **No cull-value readout before sale.** `cullValueCents`/`defaultCullPriceCentsPerHead` are computed only inside the sale handlers (`src/farmbench/tools/livestock/registry-livestock.ts:1202`, `src/farmbench/tools/registry/animal-care.ts:688`), not surfaced by any read tool or dry-run preview (`src/farmbench/tools/dry-run.ts#withDryRun` wraps machinery/labor/markets/finance, not livestock). A cull candidate's realizable value is discoverable only by executing the cull. (DCR-10)

## Exact fixes

- Add a `get_housing_status` tool in `src/farmbench/tools/registry/housing.ts#housingToolEntries` that returns each facility's `kind`, `capacityHead`, `housingOccupancy(state.housings, state.livestock)`, assigned head and free stalls, and include a `housing` summary in `buildObservation`.
- Extend the `herds` projection in `src/farmbench/engine/observe.ts#allHerds`/`buildObservation` with `conditionScore`, `scc`, `mastitis`, `cullValueCentsPerHead` (from `defaultCullPriceCentsPerHead`), `arrivalStandstillDaysRemaining`, `dryOffDue` and `feedReserveDays`.
- Make `get_herd_status`/`get_genetics` default to the active dairy herd when one exists, or require `herdId` with a clear `requires: get_herd_status` rejection.
- Publish a dry-run or read-only `preview_cull_value` tool that calls `defaultCullPriceCentsPerHead` without mutating state, so cull value is visible before the sale.

## Findings

DCR-05, DCR-10, DCR-13.
