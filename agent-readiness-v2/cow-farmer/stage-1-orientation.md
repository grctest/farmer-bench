# Stage 1 — Orientation

## Intended behavior (design docs)

`lat.md/livestock.md#Herds` says `get_herd_status` publishes ledger-derived care ages, neglect flag and reasons "without hidden truth", so an agent sees due feed/water/bedding/vet/inspection work. `lat.md/livestock.md#Dairy and processing` documents milk grade, cold-chain failure, dry-off and the calibrated Wood-curve lactation cycle. `lat.md/livestock-systems.md#Preventive herd health` and `#Advanced reproduction` say `get_herd_health_status` and `get_advanced_reproduction_status` expose due health tasks and pending timed AI. `lat.md/tool-catalog.md#Info, compliance, and systems` describes `get_profit_levers` as a read-only lever list with prerequisites; `lat.md/crops.md#Forage enterprise` gives `manage_forage` budget/cover status; `lat.md/tools.md#Observations` promises alerts and a `readiness.herdCare` view.

## What works now

- All five named tools are registered and return real state: `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:63,141-205`), `get_herd_health_status` / `schedule_health_programme` / `run_herd_diagnostic` (`registry/herd-health.ts:18-107`), `get_advanced_reproduction_status` (`registry/advanced-reproduction.ts:85`), `get_profit_levers` (`engine/profit-opportunities.ts:188-194`), `get_crop_guide` (`registry/observability.ts`).
- Care-due reasons, neglect flags, herd-health coverage and pending AI are visible. `get_herd_status` now also carries `colostrum`, `minerals`, `standstill` and `care` (`foundation.ts:177-180`).
- Wave A enriched observation opportunities with `id`/`tool`/`label`/`requires` and added state-backed deadlines (`src/farmbench/engine/observe.ts:841-848`, `implementation-status.md` Fourth pass).

## What is broken / missing now

1. **No lactation/gestation visibility in `get_herd_status`.** The base payload (`foundation.ts:155-181`) has no `lactationDay`, `breeding.daysBred`, `gestationDays`, calving date or feed reserve; a per-cow dairy view exists only for `detail:'individual'` (`:190-205`). The agent must call the paid `pregnancy_check` (`registry-livestock-husbandry.ts:556-589`) to learn due dates. (F10)
2. **No dairy/calving/dry-off/tank/feed-reserve/housing alerts.** `observe.ts#allAlerts` (`:679-713`) calls herd-health, advanced-reproduction, forage, manure, herd-work and predation helpers, but no dairy helper. `tankDumpNotice` only pushes a `notice` (`livestock-tick.ts:810-828`). Seed-1 probe: cattle-specific alert ids in observation = `[]`. (F10)
3. **The observation never shows a cattle opportunity.** `MAX_OBSERVED_OPPORTUNITIES = 4` (`observe.ts:29`) and a fixed-order slice (`:841-842`) means the four slots are always `crop, value_added_line, direct_sale, perennial` — verified both before and after buying three cattle herds. (N1)
4. **`get_profit_levers` misroutes cattle revenue.** Levers include generic `herd -> manage_livestock`, `health -> schedule_health_programme`, `processing -> build_processing_line` (a value-added line) and `automation -> buy_automation`; no milk/parlor/cull/`send_to_processing` lever. (F11)
5. **`get_herd_health_status` needs an undiscoverable `herdId`.** Bare call returned `{"herdId":"","tasks":[],"due":[],"coveragePct":100}` — healthy-looking but empty. (L4)
6. **Livestock mutation tools are advertised before a herd exists** on herd-free openings because `availableToolsForState` ignores `prerequisite` (`tools/registry.ts:431-437`) and most tools lack `available` (F8); moot on seed 1, which opens with a 60-head layer herd.

## Exact fixes

- Extend `herdStatus` (`src/farmbench/tools/registry/foundation.ts:155-181`) with `lactationDay`, `breeding.status`, `daysBred`, `gestationDays`, `calvingDate` and `feedReserveKg`; derive `calvingDate` from `BREEDING_WINDOWS[tag].gestationDays`.
- Add `dairyAlerts`, `calvingAlerts`, `dryOffAlerts`, `feedReserveAlerts`, `housingAlerts` to `observe.ts#allAlerts`, reusing `tankDumpNotice`, `colostrumStatus`, `shouldDryOff`, `checkHousingCapacity`, `herd.feedReserveKg`.
- Rank `visibleProfitOpportunities` by active domain (livestock-first when `state.livestock.length > 0` and no crop stand) or raise the observation cap; add levers for `buy_machine(milking_parlor, financed)`, `manage_livestock collect`, `sell_product milk`, `process_livestock`, `cull_livestock`, `send_to_processing` in `engine/profit-opportunities.ts:15-142`.
- Default `get_herd_health_status` to the first owned herd when `herdId` is absent (`registry/herd-health.ts:90-104`).
- Add `available: s => s.livestock.length > 0` + `prerequisite: 'livestock'` to the ungated mutation tools listed in F8, or honor `prerequisite` in `availableToolsForState`.
