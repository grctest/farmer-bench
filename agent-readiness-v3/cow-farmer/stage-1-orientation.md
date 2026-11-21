# Stage 1 — Orientation

## Intended behavior (design docs)

`lat.md/livestock.md#Herds` promises that `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons so an agent can see due feed, water, bedding, vet and inspection work without hidden truth. `lat.md/livestock-systems#Advanced reproduction` says `get_advanced_reproduction_status` surfaces pending AI, and `lat.md/livestock-systems#Preventive herd health` says `get_herd_health_status` exposes health-programme coverage and due tasks. `lat.md/tools#Observations` says `buildObservation` publishes compact per-herd views, alerts and a bounded opportunity list with `tool`/`label`/`requires`, and `lat.md/tool-catalog#Info, compliance, and systems` registers `get_profit_levers` as a read-only list of revenue and cost-saving levers. `lat.md/livestock.md#Dairy and processing` describes the 305-day lactation, 60-day dry-off and cold-chain notice the agent should be able to observe.

## What works now

- All four named orientation tools are exposed on seed 1 and return real state: `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `get_profit_levers`, plus `get_observation` and `get_crop_guide` (probe: all `OK`, seed-1 opening herd `H-001 layer` head 60).
- `get_herd_status` now publishes the central dairy cycle fields: `lactationDay`, `breeding.status`, `breeding.daysBred`, `gestationDays`, `calvingDate` (days until calving) and `colostrum` state (`src/farmbench/tools/registry/foundation.ts:142-215`). Probe after buying a bred dairy cow returned `lactationDay:null` (pre-calving), `breeding:{status:'bred',daysBred:270}`, `gestationDays:283`, `calvingDate:14`.
- `buildObservation` now emits cattle-specific alerts: a dairy tank-dump alert, a dry-off alert driven by `shouldDryOff`, a `calving:<herd>:due` alert within 14 days of `gestationDays`, an attrition-risk alert for disease/critical health, and a scheduled-`parturition` due alert (`src/farmbench/engine/observe.ts:1786-1855`). Probe after buying the bred cow produced `calving:H-002:due:medium`.
- The opportunity slice is now livestock-aware. `get_profit_levers` returns 36 levers including `dairy`, `herd`, `health`, `livestock_processing`, `bootstrap_herd` (`src/farmbench/engine/profit-opportunities.ts:126-132,336-345`), and the observation ranks by active domain. Probe: opportunities changed from `poultry,crop,livestock_processing,herd` to `dairy,poultry,crop,livestock_processing` immediately after buying a dairy herd — v1/v2 F11 and N1 are fixed.
- `get_advanced_reproduction_status` reports per-herd protocol/transfer seams and pending AI (`src/farmbench/tools/registry/advanced-reproduction.ts:83-104`).

## What is broken / missing now

1. **No dedicated feed-reserve or housing-capacity alerts (F10 residual).** `observe.ts#allAlerts` has dairy, calving, attrition, manure, forage, herd-work and predation helpers, but no alert that reads `herd.feedReserveKg` against `reserveCoverageDays` or `checkHousingCapacity`; `feedReserveKg` appears only in the herd-status payload (`observe.ts:689-691`). A cattle-only agent must poll `get_herd_status` and reason about cover itself.
2. **`get_herd_health_status` bare call still targets the first herd (L4 residual).** Probe `{}` returned `{"herdId":"H-001","tasks":[],"due":[],"coveragePct":100}` — the opening layer herd, not an empty result as in v2. A cattle agent must pass the dairy `herdId` explicitly; the tool description does not say that a bare call picks herd 1.
3. **Four-slot opportunity cap still truncates the catalog (`observe.ts:43`).** Livestock-first ranking fixed the cattle-first case, but a mixed farm still sees only four levers in the prompt observation; `get_profit_levers` remains the complete list.
4. **No cow-specific calving-date field on the base herd object.** `calvingDate` is exposed by `get_herd_status` (derived from `BREEDING_WINDOWS` and `daysBred`) but not carried on `HerdState`, so other consumers must recompute it.

## Exact fixes

- Add `feedReserveAlerts`/`housingAlerts` helpers to `src/farmbench/engine/observe.ts#allAlerts`, reusing `reserveCoverageDays` (`livestock-reserves.ts`) and `checkHousingCapacity` (`housing.ts`), and emit them with `requires` naming `manage_livestock`/`manage_pasture`.
- Make `src/farmbench/tools/registry/herd-health.ts` `get_herd_health_status` default to the first *dairy/meat* herd (or return all herds with `coveragePct` per herd) and state that behavior in its `description`.
- Raise or domain-partition `MAX_OBSERVED_OPPORTUNITIES` (`observe.ts:43`) so a cattle-only agent sees at least one health, one breeding and one sale lever.
- Store `calvingDate` on `herd.breeding` when a `breed` commits (`registry-livestock-husbandry.ts:458-467`) so every reader shares the due date.
