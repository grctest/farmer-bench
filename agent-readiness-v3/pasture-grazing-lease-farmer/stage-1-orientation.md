# Stage 1 — Orientation: does the agent see the grass budget?

## Intended behavior

The agent should see, before committing to a season, how much forage its herd needs versus the grazing days its leased pasture can supply: standing forage and acres, rest clocks, stocking density, grazing-days-available, and lease dues with enabling tools. `lat.md/tool-catalog.md#Observation and memory` says `get_observation` "exposes farm and document reads" and `lat.md/tools.md#Observations` says it "projects fields, herds ... alerts, deadlines ... into one `Observation`" and surfaces opportunities with `tool`, `label` and `requires`. `lat.md/nutrient-herd-detail.md#Reserves and mortality` defines `reserveCoverageDays` as the projected days of cover. `lat.md/livestock-systems.md#Housing and grazing` names `grazingDaysAvailable` as the bound on a rotation.

## What works now (verified, seed 1)

- `get_observation` returns a broad `Observation` (`src/farmbench/engine/observe.ts#buildObservation`): `fields`, `herds`, `alerts`, `deadlines`, `opportunities`, `cashFlow`, `finance`, `readiness`, `workOrders`.
- Lease obligations are visible early: `buildObservation` pushes `lease_notice`, `lease_renewal` and a dated `lease_rent` deadline with `enablingTool: 'get_upcoming_obligations'` (`src/farmbench/engine/observe.ts:1705-1733`). PG-P1 showed a day-1 `lease_rent` deadline of 450,000¢ and a second on day 215.
- `get_lease_status` lists every agreement with `structure`, `installments`, `noticeDay`, `renewalDay` and `upcomingRent`; `get_upcoming_obligations {horizonDays:365}` lists all dated payables.
- `get_herd_guide` is phase `*` and publishes the housing/pasture economics matrix (`src/farmbench/tools/registry/housing.ts:98-110`, `:526-538`), so housing trade-offs are learnable.
- `get_run_config` reports `standard` / `full` observability, so the agent knows it is not fidelity-limited.

## What is broken or missing now

1. **No grass budget in the observation.** `buildObservation` contains no reference to `pastureAcres`, `forageKgHa`, `paddock`, `restDays`, `grazingDensity` or grazing days (grep of `src/farmbench/engine/observe.ts` finds only lease deadline code at `:1705-1733`). PG-P4's `Observation.fields` rows carried only `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, `soilNitrateKgHa`; the `herds` rows carried `feedReserveKg`, `healthPct`, `waterReserveL`, `productUnits` — no cover days or feed quality. The agent cannot compare herd demand against leased grazing days from the primary read.
2. **The only forage read is undiscoverable.** `manage_pasture action=status` returns `pastureAcres`, `forageKgHa`, `forageKg` (`src/farmbench/tools/registry/field-work.ts:1019-1034`), but it is absent from `Observation.deadlines`, `alerts` and the four-item opportunity slice. PG-P1's opportunities were `poultry`, `crop`, `livestock_processing`, `herd`; PG-P4's were `poultry`, `crop`, `wool`, `livestock_processing` — never a pasture/graze lever.
3. **Cover-day and grazing-day helpers are dead.** `reserveCoverageDays` (`src/farmbench/engine/livestock-reserves.ts:240`), `reserveQualityReport` (`:254`) and `grazingDaysAvailable` (`src/farmbench/engine/housing-grazing.ts:75`) have no production callers (grep across `src`/`tests` finds only their definitions). The documented cover-day projection and rotation bound never reach a tool.
4. **Dues are visible but the benefit is not.** The agent sees a 250,000¢ AUM lease installment on day 1 (PG-P2) but nothing that says those 100 AUM created zero grazable acres (PG-2). Rent visibility without asset visibility is actively misleading.
5. **No enabling tool for grazing.** `get_profit_levers`' catalog includes `manage_forage` and `terminate_intercrop` but no `manage_pasture`, `lease_pasture` or paddock tool (`src/farmbench/engine/profit-opportunities.ts:17-194`), and the provider core-tool cheat sheet (`src/farmbench/providers/prompt.ts`) names none of them.

## Exact fixes

- Add a `grazing` view to `buildObservation` (`src/farmbench/engine/observe.ts`): per field `pastureAcres`, `forageKgHa`, `forageKg`; per paddock `restDays`, `residualCm`, `parasiteLoad`, `fenceOk`; herd `stockingDensityAuHa`, `sustainableAuHa`, `grazingDaysAvailable`, `feedCoverDays`. Populate from the existing helpers rather than new state.
- Wire `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:254`) and `grazingDaysAvailable` (`src/farmbench/engine/housing-grazing.ts:75`) into `get_herd_status` and `buildObservation` so cover days and rotation bounds become agent-visible.
- Add a `grazing` entry to `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) with `tool: 'manage_pasture'` and `requires: 'a leased or owned field assignable to pasture'`, and a one-line grazing/pasture reminder to the provider cheat sheet (`src/farmbench/providers/prompt.ts`).
- Tie the `lease_rent` deadline data to the lease's leased acres/AUM and whether those acres are bound to a pasture field, so the deadline names its enabling tool (`manage_pasture action=assign`) until the grass is materialised.
