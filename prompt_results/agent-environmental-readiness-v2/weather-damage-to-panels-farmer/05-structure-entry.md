# Stage 5 — Structure entry

Question: does a damaged structure reduce energy capacity, and does the settlement price that damage?

Status vs previous audit: unchanged. Damage does derate output, but the settlement is a
single end-of-year snapshot and the floor ignores condition.

## What works

- **source-verified** `convert_field_to_energy`
  (`src/farmbench/engine/diversified-enterprises.ts:683-845`) records a solar/wind site,
  appends a structure `{id: site.id, name: '<tech> energy installation', capacity: acres,
  condition: 100, resaleValueCents: capital × DIVERSIFIED_RESALE_SHARE (0.6)}`
  (`800-810`), books capital and a 10% decommission liability behind once keys, and writes
  the field `energyUse` seam so cropping stops.
- **source-verified** `settleEnergyContracts`
  (`diversified-enterprises.ts:896-1080`) is the single kWh authority: it meters each site
  once per site-year behind a ledger once key, looks the structure up by site id
  (`954`), multiplies generated kWh by `energyCapacityFactor(condition)` (`955,960`), pays the
  on-farm contracted share and credits only the export share to the export meter
  (`1062-1065`), which `sell_power_export`/`settle_power_export` cashes
  (`src/farmbench/engine/power-system.ts:524-565,632-757`).
- **source-verified** the structure is repairable through the ordinary `repair_structure`
  path (after a completed loader construct work order on it), and `energyPaybackYears` can
  price condition when given a site (`diversified-enterprises.ts:384-425`).

## Gaps

- **F4 [Medium]** A missing site structure reads as condition 100:
  `structureById.get(site.id)` then `structure?.condition ?? 100`
  (`diversified-enterprises.ts:954-955`; same fallback in `diversification.ts:480`).
- **F6 [Low]** The contracted floor pays a destroyed array: at condition 0,
  `kwhGenerated = 0` but revenue is still `annualRevenue × 0.4 × 0.5`
  (`diversified-enterprises.ts:105,969-983`).
- **N5 [Medium]** Settlement is a single day-365 snapshot: `ENERGY_SETTLEMENT_DAYS = 365`
  (`280`), a `clock.day < 365` refusal (`920-932`), and a full 365-day solar/wind total
  (`937-939`). `site.installedDay` is never consulted, so a site converted on day 364 banks a
  full year at day 365; there is no settlement-due alert; a missed day-365 call loses the
  year because the once key is year-scoped (`508-513`); and the day-365 condition prices the
  whole year (`955`).
- **N9 [Low]** Settlement data publishes only `settlements[0].conditionFactor`
  (`diversified-enterprises.ts:1076`), and the condition-aware payback branch has no caller
  (`834`; `diversification.ts:458`).

## Fix

- Treat a missing structure as condition 0 or refuse (`PRECONDITION_FAILED`) (F4).
- Scale the floor by `conditionFactor` or withhold below a service threshold (F6).
- Prorate the season by `installedDay`, alert on the settlement day, and allow an un-settled
  prior year to settle (N5).
- Publish per-site condition factor, generated kWh and revenue (N9).
